import hashlib
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch

from seeder import audio
from seeder.models import ContentManifest, SeedAtom, SeedEdge


class FakeConfig:
    sample_rate = 22050
    phoneme_id_map = {token: [index] for index, token in enumerate(
        ('^', '_', '$', 'Ø', 'x', 'iang', '1', '2', '3', '4', '5', 'm', 'a', 'y', 'o'))}


class FakeVoice:
    config = FakeConfig()

    def __init__(self):
        self.tokens = []
        self.ids = []

    def phonemes_to_ids(self, tokens):
        self.tokens.append(tuple(tokens))
        return [self.config.phoneme_id_map[token][0] for token in tokens]

    def phoneme_ids_to_audio(self, ids):
        self.ids.append(tuple(ids))
        return [0.0, 0.5, -0.5] * 100


def manifest(*readings):
    atoms = [SeedAtom(f'syllable:{reading}', 'syllable', 'pinyin', reading, reading,
                      pinyin=reading) for reading in readings]
    atoms.extend((
        SeedAtom('character:u4e00', 'character', 'hanzi', '一', '一', pinyin=readings[-1]),
        SeedAtom('initial:m', 'initial', 'pinyin', 'm', 'm'),
        SeedAtom('final:a', 'final', 'pinyin', 'a', 'a'),
        SeedAtom('tone:1', 'tone', 'pinyin', '1', '1'),
    ))
    edges = [
        SeedEdge(f'syllable:{reading}', root, index, 'phoneme', ('hear',))
        for reading in readings for index, root in enumerate(('initial:m', 'final:a', 'tone:1'))
    ]
    return ContentManifest({}, tuple(atoms), tuple(edges), (), 'digest')


def basename(reading):
    return f'syllable_{reading}_{audio.VOICE_SHA256}'


class AudioTests(unittest.TestCase):
    def setUp(self):
        self.temp = TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.voice_path = self.root / 'voice.onnx'
        self.voice_path.write_bytes(b'model')
        self.config_path = self.root / 'voice.onnx.json'
        self.config_path.write_bytes(b'config')
        self.output = self.root / 'audio'
        self.fake_voice = FakeVoice()
        self.addCleanup(patch.stopall)
        patch.object(audio, 'VOICE_SHA256', hashlib.sha256(b'model').hexdigest()).start()
        patch.object(audio, 'CONFIG_SHA256', hashlib.sha256(b'config').hexdigest()).start()
        patch.object(audio, '_load_voice', return_value=self.fake_voice).start()
        patch.object(audio, '_convert_wav_to_mp3', side_effect=self.fake_convert).start()
        patch.object(audio, '_valid_mp3', side_effect=self.fake_valid).start()

    @staticmethod
    def fake_convert(wav_path, mp3_path):
        assert wav_path.stat().st_size > 44
        mp3_path.write_bytes(b'ID3' + b'valid' * 30)

    @staticmethod
    def fake_valid(path):
        return path.is_file() and path.read_bytes().startswith(b'ID3valid')

    def test_exact_tokens_and_tone_ids(self):
        result = audio.render_audio(manifest('ma1', 'ma2', 'ma3', 'ma4', 'ma5'),
                                    self.voice_path, self.output)
        self.assertEqual(self.fake_voice.tokens,
                         [('m', 'a', str(tone)) for tone in range(1, 6)])
        self.assertEqual([ids[-1] for ids in self.fake_voice.ids],
                         [self.fake_voice.config.phoneme_id_map[str(tone)][0]
                          for tone in range(1, 6)])
        self.assertEqual(result.basenames['character:u4e00'], basename('ma5'))
        self.assertEqual(result.basenames['initial:m'], basename('ma1'))
        self.assertEqual(result.basenames['final:a'], basename('ma1'))
        self.assertEqual(result.basenames['tone:1'], basename('ma1'))

    def test_zero_initial_and_exceptional_yo(self):
        seed = ContentManifest({}, (
            SeedAtom('syllable:yo1', 'syllable', 'pinyin', 'yō', 'yō', pinyin='yo1'),
            SeedAtom('initial:zero', 'initial', 'pinyin', 'Ø', 'Zero initial'),
        ), (SeedEdge('syllable:yo1', 'initial:zero', 0, 'initial', ('hear',)),), (), 'digest')
        result = audio.render_audio(seed, self.voice_path, self.output)
        self.assertEqual(self.fake_voice.tokens, [('y', 'o', '1')])
        self.assertEqual(result.basenames['initial:zero'], basename('yo1'))

    def test_exemplar_is_independent_of_manifest_order(self):
        result = audio.render_audio(manifest('ma3', 'ma1', 'ma2'),
                                    self.voice_path, self.output)
        self.assertEqual(result.basenames['initial:m'], basename('ma1'))
        self.assertEqual(result.basenames['final:a'], basename('ma1'))
        self.assertEqual(result.basenames['tone:1'], basename('ma1'))

    def test_unsafe_reading_never_becomes_a_filename(self):
        seed = ContentManifest({}, (
            SeedAtom('syllable:../escape1', 'syllable', 'pinyin', 'bad', 'bad',
                     pinyin='../escape1'),
        ), (), (), 'digest')
        with self.assertRaises(ValueError):
            audio.render_audio(seed, self.voice_path, self.output)
        self.assertFalse(self.output.exists())

    def test_hash_mismatch_fails_before_model_load_or_publish(self):
        for path in (self.voice_path, self.config_path):
            with self.subTest(path=path):
                original = path.read_bytes()
                path.write_bytes(b'wrong')
                with self.assertRaisesRegex(ValueError, 'SHA-256'):
                    audio.render_audio(manifest('ma1'), self.voice_path, self.output)
                self.assertFalse(self.output.exists())
                self.assertEqual(self.fake_voice.tokens, [])
                path.write_bytes(original)

    def test_missing_and_corrupt_clips_are_rerendered(self):
        seed = manifest('ma1')
        audio.render_audio(seed, self.voice_path, self.output)
        self.assertEqual(len(self.fake_voice.ids), 1)
        audio.render_audio(seed, self.voice_path, self.output)
        self.assertEqual(len(self.fake_voice.ids), 1)
        clip = self.output / f'{basename("ma1")}.mp3'
        clip.write_bytes(b'corrupt')
        audio.render_audio(seed, self.voice_path, self.output)
        self.assertEqual(len(self.fake_voice.ids), 2)
        clip.unlink()
        audio.render_audio(seed, self.voice_path, self.output)
        self.assertEqual(len(self.fake_voice.ids), 3)

    def test_valid_clip_from_another_voice_is_not_reused(self):
        seed = manifest('ma1')
        first = audio.render_audio(seed, self.voice_path, self.output)
        self.voice_path.write_bytes(b'another-model')
        with patch.object(audio, 'VOICE_SHA256', hashlib.sha256(b'another-model').hexdigest()):
            second = audio.render_audio(seed, self.voice_path, self.output)
        self.assertNotEqual(first.basenames['syllable:ma1'],
                            second.basenames['syllable:ma1'])
        self.assertEqual(len(self.fake_voice.ids), 2)

    def test_synthesis_or_conversion_failure_leaves_no_partial_mp3(self):
        seed = manifest('ma1')
        with patch.object(self.fake_voice, 'phoneme_ids_to_audio', side_effect=RuntimeError('synth')):
            with self.assertRaisesRegex(RuntimeError, 'synth'):
                audio.render_audio(seed, self.voice_path, self.output)
        self.assertEqual(list(self.output.glob('*.mp3')), [])
        def failed_conversion(_wav_path, mp3_path):
            mp3_path.write_bytes(b'partial')
            raise RuntimeError('ffmpeg')

        with patch.object(audio, '_convert_wav_to_mp3', side_effect=failed_conversion):
            with self.assertRaisesRegex(RuntimeError, 'ffmpeg'):
                audio.render_audio(seed, self.voice_path, self.output)
        self.assertEqual(list(self.output.glob('*.mp3')), [])
        self.assertEqual(list(self.output.iterdir()), [])


if __name__ == '__main__':
    unittest.main()
