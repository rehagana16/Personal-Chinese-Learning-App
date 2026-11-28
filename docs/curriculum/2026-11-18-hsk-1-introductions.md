# HSK 1 chapter 2 - Introductions

Status: Implemented for the isolated preview with provisional synthesized dialogue.
Listening and reading use graded practice, a grouped quiz, targeted correction, and separate spaced-review records.
Speaking is a private model-and-repeat activity with pronunciation review and scored speaking pending.
Prerequisite: First Numbers.
Setting: Meet a classmate at the school entrance and read their student card.

Version 2 opens with 你好 and 我叫, then teaches 你叫, 什么, and 名字 in two more short steps.
Each word has pinyin, meaning, and its own slow recording.
Listening choices use the romanized names, while the reading task asks the learner to distinguish the card's name from its student number.
An existing version 1 pass still opens Notice Board.

## Objectives

| Objective ID | Independent outcome | HSK 3.0 source |
| --- | --- | --- |
| `introductions:hear-name` | Identify the name in a short spoken meeting. | PDF p. 5, Level 1 task 1, listening to basic personal information. |
| `introductions:read-name` | Find the name in a short student-card entry. | PDF p. 5, Level 1 task 1, reading basic personal information. |
| `introductions:ask-name` | Ask someone's name and respond to the same question. | PDF p. 5, Level 1 task 1, asking and answering basic personal information. |

The first lesson covers names.
The [age follow-up](../../apps/api/src/lesson/school-age.ts) opens at the same school after either edition of the name lesson.
The [nationality follow-up](../../apps/api/src/lesson/school-country.ts) opens after the age lesson.
The [family lesson](../../apps/api/src/lesson/school-family.ts) follows nationality and introduces short written notes alongside the earlier student cards.

## Age follow-up

Five paired vocabulary steps teach 你、我、几、岁、六、七、八、九、十 and the supplementary card label 年龄 before the conversation.
The model asks a young child 你几岁？ and answers 我七岁。
Learners take both parts aloud and compare their answer with the recording.
They also tap the school desk or use **Inspect student card** to read a written age alongside a different student number.
The listening quiz asks for six and the reading quiz asks for ten.
Each objective has a fresh correction and a separate scheduled review.

## Nationality follow-up

The syllabus names nationality (国籍) among the personal details on PDF page 5.
Learners ask 你是哪国人？ and hear the model answer 我是印度尼西亚人。
Six pairs of word cards introduce the question, country names and card label before the exchange.
中国、哪、国 and 人 are new direct matches in the Level 1 inventory.
英国、美国、印度尼西亚 and 国籍 are supplementary words for this task.
Guided listening contrasts 不是 with 我是, and the learner taps the school desk to locate 国籍 alongside the familiar age field.
The independent quiz asks for the United Kingdom by ear and the United States on a card.
Separate corrections and scheduled reviews use fresh prompts, including a speaker who rules out one country before naming another.
Spoken production is private practice.

## Family introductions

Six vocabulary pairs teach 这 and 那, the question 这是谁？, the possessive 我的, and words for parents and older and younger siblings.
The word card for 谁 and the model question use shuí, the reading produced by the pinned voice.
The syllabus also lists shéi.
The model reply 这是我的姐姐。 means “This is my older sister.”
The guided examples introduce two relatives at a time, using 这 for the person nearby and 那 for the person farther away.
The learner taps the school desk to open a family note and privately rehearses introducing a real or imagined relative.
The listening quiz identifies the younger sister farther away, and the written quiz identifies the older sister nearby.
Corrections and later reviews change the relatives or their positions.

## Name lesson vocabulary

| Text | Pinyin | Meaning | Vocabulary row |
| --- | --- | --- | --- |
| 你好 | nǐ hǎo | hello | 147 |
| 你 | nǐ | you | 146 |
| 我 | wǒ | I, me | 221 |
| 叫 | jiào | to be called, in this exchange | 91 |
| 什么 | shénme | what | 182 |
| 名字 | míngzi | name | 128 |

Teach the pronouns and the question word 什么 in context with a verb-predicate sentence (PDF pp. 386-387).
Use personal names as scene-specific examples.
Use the short question and response as complete chunks, then show which part changes for a new name.

## Learn and practice

Model the entire exchange first, with English help and separately replayable lines.

| Speaker | Original script | Meaning |
| --- | --- | --- |
| Guide | 你好！你叫什么名字？ | Hello! What's your name? |
| Classmate | 你好！我叫林可。 | Hello! My name is Lin Ke. |

Use the slow playback rate of 0.65x with pitch preserved for the complete exchange and the replayable lines.
In the worked example, replay the classmate's line and highlight 林可 on a card labelled 名字.
For supported listening practice, play 我叫王安 with the names 林可 and 王安 as options.
For supported reading practice, ask for the name on 王安's card.
For private speaking practice, replay the guide's question and pause to answer using your own name.
Replay both model lines to compare the exchange.

## Independent quiz

| Objective | Initial item | Expected outcome | Targeted correction and fresh check |
| --- | --- | --- | --- |
| `introductions:hear-name` | Play 你好！我叫陈山。 without a transcript, with 陈山 and 林可 as choices. | Select 陈山. | Replay the model and point out the name after 我叫, then play 我叫李宁。 and ask for the name. |
| `introductions:read-name` | Show a card with 名字 followed by 刘雨 and the number 3 on a separate line. | Select 刘雨 as the name. | Identify the label on a worked card, then read the name 张明 from a fresh card. |
| `introductions:ask-name` (planned assessment) | Ask the learner to ask for the guide's name, then play the guide asking 你叫什么名字？ and have the learner introduce themselves as 李宁. | A reviewed response asks for a name and gives 李宁 in a comprehensible reply. | Compare to the model after the attempt, then repeat the exchange with a new spoken prompt and the name 周文. |

Score the closed responses in the API.
The speaking rubric checks whether the name question is comprehensible, the answer identifies the assigned person, and the utterances are understandable to a Mandarin speaker.
Accept equivalent natural language that accomplishes the task.
Offer private speaking practice and leave scored speaking incomplete until a Mandarin speaker can review the attempt or the automated rubric has been validated.
Send each assessed objective to later review with a fresh name and selection or reply after a passing assessment.
Have a Mandarin speaker check the scripts, pronunciation, speech pacing, and rubric before course release.
