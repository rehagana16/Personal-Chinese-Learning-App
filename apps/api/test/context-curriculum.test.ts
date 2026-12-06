import { expect, it } from 'vitest';
import { courseLessons, getLessonDefinition, getLessonQuestion } from '../src/lesson/catalog.js';
import { readFileSync } from 'node:fs';
import type { LessonQuestionDefinition } from '../src/lesson/pilot.js';
import { lessonWords } from '../src/media/lesson-words.js';
import { lessonDialogueBasename } from '../src/media/routes.js';

const scripts: Record<string, [string, string][]> = JSON.parse(readFileSync(
  new URL('../src/media/recordings/dialogue.json', import.meta.url), 'utf8'));

it('maps every word and scored listening prompt to its intended recording', () => {
  const expected: Record<string, string> = {
    'yard-campus/quiz-hear': '学校房间里有桌子、椅子。早上大家问问题，中午大家读书，下课大家说话。',
    'yard-campus/correct-hear': '大家早上起床上学，在房间里说话。中午大家问问题，下课大家读书。',
    'yard-campus/review-hear': '学校房间里有桌子、椅子。早上大家说话，中午大家读书，下课大家问问题。',
    'class-studies/quiz-hear': '中学学习读汉字，大学学习写汉字。',
    'class-studies/correct-hear': '小学学习说汉语，大学学习写汉字。',
    'class-studies/review-hear': '小学学习说汉语，大学学习读汉字。',
    'garden-plans/quiz-hear': '电影很好看，我们都看电影。星期天我们去玩吧，很好玩儿。',
    'garden-plans/correct-hear': '电影很好看。星期天我们听歌、唱歌吧，歌很好听。',
    'garden-plans/review-hear': '我们都去玩，很好玩儿。星期天我们去看电影吧，电影也很好看。',
    'clinic-care/quiz-hear': '你生病了，不要工作，多喝水吧。晚上我去看你。',
    'clinic-care/correct-hear': '你生病了，不要工作，去看病吧。晚上我去看你。',
    'clinic-care/review-hear': '没事，晚上不要工作，多睡觉吧。我去看你。',
    'market-shopping/quiz-hear': '手机太贵了，我不买。衣服不贵，我想买衣服。',
    'market-shopping/correct-hear': '没有水果卖。手机不贵，很便宜，我想买手机。',
    'market-shopping/review-hear': '没有衣服卖。水果很便宜，我想买水果。',
    'station-trips/quiz-hear': '朋友坐出租车来学校，她开车回家。',
    'station-trips/correct-hear': '他坐出租车去医院，朋友坐火车回家。',
    'station-trips/review-hear': '她开车来学校，朋友坐火车去医院。',
    'tea-meals/quiz-hear': '爸爸做饭。午饭吃米饭，晚饭吃菜，很好吃。',
    'tea-meals/correct-hear': '妈妈做饭。早饭吃鸡蛋，午饭吃米饭，很好吃。',
    'tea-meals/review-hear': '爸爸做饭。早饭吃鸡蛋，午饭吃菜，很好吃。',
    'welcome-requests/quiz-hear': '我不忙，很高兴。',
    'welcome-requests/correct-hear': '我很忙，不打电话。',
    'welcome-requests/review-hear': '我不忙，请问，我可以打电话吗？',
    'gate-places/quiz-hear': '我不喜欢商店，喜欢电影院。电影院很漂亮。',
    'gate-places/correct-hear': '我喜欢饭店，不喜欢电影院。饭店很好。',
    'gate-places/review-hear': '我喜欢商店，不喜欢饭店。商店很好。',
    'weather-rain/quiz-hear': '明天下雪，不下雨。', 'weather-rain/correct-hear': '今天下雪，不下雨。', 'weather-rain/review-hear': '明天下雨，不下雪。',
    'stall-sizes/quiz-hear': '我要大杯子。', 'stall-sizes/correct-hear': '我要大书包。', 'stall-sizes/review-hear': '我要小杯子。',
    'class-location/quiz-hear': '下午两点在学校上课。', 'class-location/correct-hear': '下午三点在书店上课。', 'class-location/review-hear': '在学校上课，下午一点。',
    'school-family/quiz-hear': '这是我的哥哥。那是我的妹妹。', 'school-family/correct-hear': '那是我的妈妈。这是我的姐姐。', 'school-family/review-hear': '这是我的弟弟。那是我的哥哥。',
    'school-country/quiz-hear': '我是英国人。', 'school-country/correct-hear': '我是美国人。', 'school-country/review-hear': '我不是美国人。我是中国人。',
    'school-age/quiz-hear': '我六岁。', 'school-age/correct-hear': '我十岁。', 'school-age/review-hear': '我九岁。',
    'festival-kitchen/quiz-hear': '爸爸不喜欢吃包子，喜欢吃面条儿。', 'festival-kitchen/correct-hear': '妈妈不喜欢吃面条儿，喜欢吃饺子。', 'festival-kitchen/review-hear': '爸爸喜欢吃包子，不喜欢吃面条儿。',
    'kitchen-feast/quiz-hear': '去年孩子吃一些饺子。今年家人吃一点儿面条儿，真好吃。明年再吃一些包子。',
    'kitchen-feast/correct-hear': '去年女儿吃一点儿面条儿。今年儿子吃一些包子，真好吃。明年家人还再吃饺子。',
    'kitchen-feast/review-hear': '去年儿子吃一些面条儿。今年家人吃一点儿包子，真好吃。明年孩子还再吃饺子。',
    'calendar-time/quiz-hear': '昨天二月三日，四点二分，晚四分钟。星期日二月四号，一点三分，早三分钟。明天三月一日，二百分钟，一半。',
    'calendar-time/correct-hear': '昨天一月二号，三百分钟，一半。星期日一月三日，二点四分，晚三分钟。明天一月四号，四点一分，早四分钟。',
    'calendar-time/review-hear': '昨天三月二日，一点四分，早三分钟。星期日三月三号，四点二分，晚四分钟。明天三月四日，一千分钟，一半。',
    'social-calls/quiz-hear': '小朋友住家。男朋友有事。女朋友有电话。',
    'social-calls/correct-hear': '女朋友有事。小朋友有电话。男朋友住家。',
    'social-calls/review-hear': '女朋友有电话。男朋友住家。小朋友有事。',
    'home-directions/quiz-hear': '电视在外边。车在这边。电脑在那边。',
    'home-directions/correct-hear': '电脑在外边。电视在这边。车在那边。',
    'home-directions/review-hear': '车在外边。电视在这边。电脑在那边。',
    'shop-pets/quiz-hear': '这个店一只狗。那个店穿一件衣服。那些买一只猫。',
    'shop-pets/correct-hear': '这个店一只猫。那个店一只狗。那些买一件衣服。',
    'shop-pets/review-hear': '这个店一件衣服。那个店一只狗。那些买一只猫。',
    'study-senses/quiz-hear': '有的能听见课。有些睡一下休息。有点儿病看一下字。',
    'study-senses/correct-hear': '有的睡一下休息。有些能看见字。有点儿病听见课。',
    'study-senses/review-hear': '有的睡一下休息。有些能听见课。有点儿病看见字。',
    'hsk1-mock/quiz-hear': '明天家人吃饺子。朋友商店买便宜水果。老师大学学习汉语。下雨坐火车医院。',
    'hsk1-mock/correct-hear': '下雨家人吃饺子。朋友坐火车医院。老师商店买便宜水果。明天大学学习汉语。',
    'hsk1-mock/review-hear': '明天坐火车医院。老师商店买便宜水果。朋友大学学习汉语。下雨家人吃饺子。',
    'hsk2-transit/quiz-hear': '左边打车近。右边地铁。机场公交车远。',
    'hsk2-transit/correct-hear': '左边公交车近。右边打车。机场地铁远。',
    'hsk2-transit/review-hear': '左边公交车近。右边地铁。机场打车远。',
    'hsk2-travel/quiz-hear': '里面旅游慢。外面酒店楼。旁边出国飞外国。',
    'hsk2-travel/correct-hear': '里面出国飞外国。外面旅游快。旁边酒店楼。',
    'hsk2-travel/review-hear': '里面旅游快。外面出国飞外国。旁边酒店楼。',
    'hsk2-cafe/quiz-hear': '肉跟奶茶不错。鱼跟咖啡。送花已经拿绿茶。',
    'hsk2-cafe/correct-hear': '肉跟绿茶。鱼跟奶茶。送花一会儿拿咖啡。',
    'hsk2-cafe/review-hear': '肉跟咖啡。鱼跟奶茶最不错。送花拿绿茶。',
    'hsk2-shop/quiz-hear': '商场颜色：红色手表。白色裤子。绿色包。',
    'hsk2-shop/correct-hear': '商场颜色：红色包。白色手表。绿色裤子。',
    'hsk2-shop/review-hear': '商场颜色：红色裤子。白色手表。绿色包。',
    'hsk2-sports/quiz-hear': '一周运动：晴踢足球。阴跑步。有时打篮球。',
    'hsk2-sports/correct-hear': '一周运动：晴打篮球。阴踢足球。有时跑步。',
    'hsk2-sports/review-hear': '一周运动：晴跑步。阴踢足球。有时打篮球。',
    'hsk2-hobby/quiz-hear': '爱好：小时候鸟。自己跳舞。希望画有意思。',
    'hsk2-hobby/correct-hear': '爱好：小时候画。自己鸟。希望跳舞有意思。',
    'hsk2-hobby/review-hear': '爱好：小时候跳舞。自己鸟。希望画有意思。',
    'hsk2-health/quiz-hear': '药店：头疼床。眼睛疼洗手间。手疼药。',
    'hsk2-health/correct-hear': '药店：头疼洗手间。眼睛疼药。手疼床。',
    'hsk2-health/review-hear': '药店：头疼药。眼睛疼洗手间。手疼床。',
    'hsk2-family/quiz-hear': '爷爷奶奶介绍。丈夫妻子生日。男孩儿女孩儿过年。',
    'hsk2-family/correct-hear': '爷爷奶奶过年。丈夫妻子介绍。男孩儿女孩儿生日。',
    'hsk2-family/review-hear': '爷爷奶奶生日。丈夫妻子介绍。男孩儿女孩儿过年。',
    'hsk2-school/quiz-hear': '进来考试。出去本子。过来词。',
    'hsk2-school/correct-hear': '进来词。出去考试。过来本子。',
    'hsk2-school/review-hear': '进来本子。出去考试。过来词。',
    'hsk2-online/quiz-hear': '上来因为所以。下来上网。下去记得。',
    'hsk2-online/correct-hear': '上来记得。下来因为所以。下去上网。',
    'hsk2-online/review-hear': '上来上网。下来因为所以。下去记得。',
    'hsk2-mock/quiz-hear': '过年打篮球跳舞。爷爷高中考试上网。晴地铁机场出国旅游。药店饭馆咖啡商场手表。',
    'hsk2-mock/correct-hear': '过年饭馆咖啡商场手表。爷爷打篮球跳舞。晴高中考试上网。药店地铁机场出国旅游。',
    'hsk2-mock/review-hear': '过年高中考试上网。爷爷地铁机场出国旅游。晴饭馆咖啡商场手表。药店打篮球跳舞。',
    'hsk3-errands/quiz-hear': '一层查丢。二层搬家。三层打扫。',
    'hsk3-errands/correct-hear': '一层打扫。二层查丢。三层搬家。',
    'hsk3-errands/review-hear': '一层搬家。二层查丢。三层打扫。',
    'hsk3-profiles/quiz-hear': '阿姨请假。邻居护照。老人卡。',
    'hsk3-profiles/correct-hear': '阿姨卡。邻居请假。老人护照。',
    'hsk3-profiles/review-hear': '阿姨护照。邻居请假。老人卡。',
    'hsk3-office/quiz-hear': '经理决定。工作日开会。马上名单。',
    'hsk3-office/correct-hear': '经理名单。工作日决定。马上开会。',
    'hsk3-office/review-hear': '经理开会。工作日决定。马上名单。',
    'hsk3-career/quiz-hear': '同事网站。重要邮件。简单信。',
    'hsk3-career/correct-hear': '同事信。重要网站。简单邮件。',
    'hsk3-career/review-hear': '同事邮件。重要网站。简单信。',
    'hsk3-reports/quiz-hear': '变化休假假期。选择提高水平。放假打算发展。',
    'hsk3-reports/correct-hear': '变化打算发展。选择休假假期。放假提高水平。',
    'hsk3-reports/review-hear': '变化提高水平。选择休假假期。放假打算发展。',
    'hsk3-dining/quiz-hear': '饿蛋糕。渴方便面。客人饮料矿泉水。',
    'hsk3-dining/correct-hear': '饿饮料矿泉水。渴蛋糕。客人方便面。',
    'hsk3-dining/review-hear': '饿方便面。渴蛋糕。客人饮料矿泉水。',
    'hsk3-wardrobe/quiz-hear': '银行卡冰啤酒。信用卡西瓜香蕉。一共大衣衬衫。',
    'hsk3-wardrobe/correct-hear': '银行卡大衣衬衫。信用卡冰啤酒。一共西瓜香蕉。',
    'hsk3-wardrobe/review-hear': '银行卡西瓜香蕉。信用卡冰啤酒。一共大衣衬衫。',
    'hsk3-gifts/quiz-hear': '蓝短裤。黄色一双鞋。特别雨衣伞。',
    'hsk3-gifts/correct-hear': '蓝雨衣伞。黄色短裤。特别一双鞋。',
    'hsk3-gifts/review-hear': '蓝一双鞋。黄色短裤。特别雨衣伞。',
    'hsk3-rail/quiz-hear': '检票自行车船。行李箱子高铁。路口汽车司机。',
    'hsk3-rail/correct-hear': '检票汽车司机。行李箱子自行车船。路口高铁。',
    'hsk3-rail/review-hear': '检票高铁。行李箱子自行车船。路口汽车司机。',
    'hsk3-compass/quiz-hear': '东方地图。西方宾馆。北方附近街。',
    'hsk3-compass/correct-hear': '东方附近街。西方地图。北方宾馆。',
    'hsk3-compass/review-hear': '东方宾馆。西方地图。北方附近街。',
    'hsk3-clinic/quiz-hear': '发烧锻炼。感冒住院。出院洗澡刷牙。',
    'hsk3-clinic/correct-hear': '发烧洗澡刷牙。感冒锻炼。出院住院。',
    'hsk3-clinic/review-hear': '发烧住院。感冒锻炼。出院洗澡刷牙。',
    'hsk3-home/quiz-hear': '屋子冰箱。卫生间空调。周末洗衣机。',
    'hsk3-home/correct-hear': '屋子洗衣机。卫生间冰箱。周末空调。',
    'hsk3-home/review-hear': '屋子空调。卫生间冰箱。周末洗衣机。',
    'hsk3-seasons/quiz-hear': '太阳河海。月亮春天开花。刮风秋天凉快爬山。',
    'hsk3-seasons/correct-hear': '太阳秋天凉快爬山。月亮河海。刮风春天开花。',
    'hsk3-seasons/review-hear': '太阳春天开花。月亮河海。刮风秋天凉快爬山。',
    'hsk3-zoo/quiz-hear': '动物园公园花园。城市大熊猫。有名马牛羊。',
    'hsk3-zoo/correct-hear': '动物园马牛羊。城市公园花园。有名大熊猫。',
    'hsk3-zoo/review-hear': '动物园大熊猫。城市公园花园。有名马牛羊。',
    'hsk3-arena/quiz-hear': '体育馆跳游戏。球场网球。运动会羽毛球。',
    'hsk3-arena/correct-hear': '体育馆羽毛球。球场跳游戏。运动会网球。',
    'hsk3-arena/review-hear': '体育馆网球。球场跳游戏。运动会羽毛球。',
    'hsk3-arts/quiz-hear': '晚会文化新闻。画家音乐表演。报纸相机照片。',
    'hsk3-arts/correct-hear': '晚会相机照片。画家文化新闻。报纸音乐表演。',
    'hsk3-arts/review-hear': '晚会音乐表演。画家文化新闻。报纸相机照片。',
    'hsk3-campus/quiz-hear': '校长课本作业。班级图书馆电子书。放学笔记本铅笔。',
    'hsk3-campus/correct-hear': '校长笔记本铅笔。班级课本作业。放学图书馆电子书。',
    'hsk3-campus/review-hear': '校长图书馆电子书。班级课本作业。放学笔记本铅笔。',
    'hsk3-study/quiz-hear': '外语数学难题。对话词典字典。聪明复习课文。',
    'hsk3-study/correct-hear': '外语复习课文。对话数学难题。聪明词典字典。',
    'hsk3-study/review-hear': '外语词典字典。对话数学难题。聪明复习课文。',
    'hsk3-usage/quiz-hear': '一般一定应该。当然常见常用。最好几乎差不多。',
    'hsk3-usage/correct-hear': '一般几乎差不多。当然一定应该。最好常见常用。',
    'hsk3-usage/review-hear': '一般常见常用。当然一定应该。最好几乎差不多。',
    'hsk3-feelings/quiz-hear': '心里生气难过。感兴趣开心喜爱。怎么办担心着急。',
    'hsk3-feelings/correct-hear': '心里担心着急。感兴趣生气难过。怎么办开心喜爱。',
    'hsk3-feelings/review-hear': '心里开心喜爱。感兴趣生气难过。怎么办担心着急。',
    'hsk3-fellowship/quiz-hear': '叔叔欢迎过节。姐妹一块儿聊天儿。男生女生遇见认得。',
    'hsk3-fellowship/correct-hear': '叔叔遇见认得。姐妹欢迎过节。男生女生一块儿聊天儿。',
    'hsk3-fellowship/review-hear': '叔叔一块儿聊天儿。姐妹欢迎过节。男生女生遇见认得。',
    'hsk3-time/quiz-hear': '以前前年一直好久。最近新年节日。不久以后刚才一刻。',
    'hsk3-time/correct-hear': '以前前年刚才一刻。最近一直好久。不久以后新年节日。',
    'hsk3-time/review-hear': '以前前年新年节日。最近一直好久。不久以后刚才一刻。',
    'hsk3-sequence/quiz-hear': '突然以上以下。总是先然后终于。直到最后中间分开。',
    'hsk3-sequence/correct-hear': '突然中间分开。总是以上以下。直到最后先然后终于。',
    'hsk3-sequence/review-hear': '突然先然后终于。总是以上以下。直到最后中间分开。',
    'hsk3-logic/quiz-hear': '为了除了或者。可是如果只要。比如不但而且。',
    'hsk3-logic/correct-hear': '为了不但而且。可是除了或者。比如如果只要。',
    'hsk3-logic/review-hear': '为了如果只要。可是除了或者。比如不但而且。',
    'hsk3-discourse/quiz-hear': '看来变成受到。怎样好像以为。好多听说其实。',
    'hsk3-discourse/correct-hear': '看来听说其实。怎样变成受到。好多好像以为。',
    'hsk3-discourse/review-hear': '看来好像以为。怎样变成受到。好多听说其实。',
    'hsk3-mock/quiz-hear': '最近春天大熊猫健康菜单。欢迎图书馆词典开心终于。如果办公室会议高铁地图。而且比赛音乐热情节日。',
    'hsk3-mock/correct-hear': '最近比赛音乐热情节日。欢迎图书馆词典开心终于。如果春天大熊猫健康菜单。而且办公室会议高铁地图。',
    'hsk3-mock/review-hear': '最近图书馆词典开心终于。欢迎办公室会议高铁地图。如果比赛音乐热情节日。而且春天大熊猫健康菜单。',
    'workshop/quiz-hear': '爸爸在公司工作，妈妈在学校工作。', 'workshop/correct-hear': '妈妈在医院工作，爸爸在公司工作。', 'workshop/review-hear': '爸爸在学校工作，妈妈在公司工作。',
    'work-jobs/quiz-hear': '女士做医生，白天上班三小时。先生做老师，现在正在上班。公司工作，半小时下班。',
    'work-jobs/correct-hear': '先生做公司工作，白天上班三小时。女士做老师，现在正在上班。医生，半小时下班。',
    'work-jobs/review-hear': '女士非常爱做老师，白天上班三小时。先生做公司工作，现在正在上班。医生，半小时下班。',
    'introductions/quiz-hear': '你好！我叫陈山。', 'introductions/correct-hear': '我叫李宁。', 'introductions/review-hear': '我叫周文。',
    'notice-board/quiz-hear': '明天下午一点上课。', 'notice-board/correct-hear': '今天下午三点上课。', 'notice-board/review-hear': '明天下午两点上课。',
    'supply-stall/quiz-hear': '我要一支笔。', 'supply-stall/correct-hear': '我要三本书。', 'supply-stall/review-hear': '我要两支笔。',
    'weather-pavilion/quiz-hear': '明天很冷。', 'weather-pavilion/correct-hear': '今天很冷。', 'weather-pavilion/review-hear': '明天下午很热。',
    'village-gate/quiz-hear': '学校在那里。', 'village-gate/correct-hear': '超市在这里。', 'village-gate/review-hear': '学校在这里。',
    'welcome-pavilion/quiz-hear': '对不起。', 'welcome-pavilion/correct-hear': '谢谢！', 'welcome-pavilion/review-hear': '再见！',
    'tea-house/quiz-hear': '我喜欢喝水。我喜欢吃面包。', 'tea-house/correct-hear': '我喜欢吃苹果。我喜欢喝水。', 'tea-house/review-hear': '我喜欢喝茶。我喜欢吃面包。',
    'village-station/quiz-hear': '我上午坐出租车，下午坐飞机。', 'village-station/correct-hear': '我下午坐火车，上午坐出租车。', 'village-station/review-hear': '我上午坐飞机，下午坐火车。',
    'market/quiz-hear': '杯子八块，牛奶三块。', 'market/correct-hear': '面包五块，杯子三块。', 'market/review-hear': '牛奶八块，面包三块。',
    'clinic/quiz-hear': '你想休息吗？我想看医生。', 'clinic/correct-hear': '我想喝水。你想看医生吗？', 'clinic/review-hear': '你想喝水吗？我想休息。',
    'garden/quiz-hear': '妈妈喜欢看电视，爸爸喜欢唱歌。', 'garden/correct-hear': '爸爸喜欢看书，妈妈喜欢唱歌。', 'garden/review-hear': '妈妈喜欢看书，爸爸喜欢看电视。',
    'classroom/quiz-hear': '我上午上写字课，下午上汉语课。', 'classroom/correct-hear': '我下午上电脑课，上午上汉语课。', 'classroom/review-hear': '我下午上汉语课，上午上写字课。',
    'school-yard/quiz-hear': '下课后，老师唱歌。我和同学写字。', 'school-yard/correct-hear': '下课后，我和同学唱歌。老师看书。', 'school-yard/review-hear': '下课后，老师写字。我和同学看书。',
  };
  for (const [chapter, words] of Object.entries(lessonWords)) {
    const matches = courseLessons.filter(item => item.learningSteps.some(s => s.vocabulary?.some(w => w.audioId.startsWith('dialogue:' + chapter + ':'))));
    expect(matches, chapter).toHaveLength(1);
    const lesson = matches[0]!;
    const entries = lesson.learningSteps.flatMap((step) => step.vocabulary ?? []);
    expect(entries.map((word) => word.text).sort()).toEqual(words.map((word) => word.text).sort());
    for (const entry of entries) {
      const source = words.find((word) => word.text === entry.text)!;
      const basename = lessonDialogueBasename(entry.audioId);
      expect(basename).toBe(chapter + '-' + source.id);
      expect(readFileSync(new URL('../src/media/recordings/' + basename + '.mp3', import.meta.url)).length).toBeGreaterThan(500);
    }
    for (const question of [...lesson.quiz, ...lesson.corrections.map((item) => item.question), ...lesson.reviews]) {
      if (!('audioId' in question) || !question.audioId) continue;
      const [, clipChapter, number] = question.audioId.split(':');
      expect(scripts[clipChapter!]![Number(number) - 1]?.[1]).toBe(expected[chapter + '/' + question.id.split('/').at(-1)]);
    }
  }
});

it('uses taught chunks in contextual dialogue, practice, quiz, correction, and review', () => {
  const properNames = ['林可', '王安', '陈山', '李宁', '周文', '刘雨', '张明', '何玉'];
  for (const lesson of courseLessons.filter((item) => item.chapterId in scripts)) {
    // Authored contextual stops follow First Numbers.
    const taught = new Set(['一', '二', '三']);
    if (lesson.prerequisiteLessonIds.includes('introductions-1-1')) taught.add('名字');
    if (lesson.prerequisiteLessonIds.includes('introductions-1-2')) {
      taught.add('名字');
      for (const step of getLessonDefinition('introductions-1-2', 1)!.learningSteps) {
        for (const word of step.vocabulary ?? []) taught.add(word.text);
      }
    }
    if (lesson.id === 'village-station-1-1') {
      const previous = courseLessons.find((item) => lesson.prerequisiteLessonIds.includes(item.id));
      expect(previous?.chapterId).toBe('tea-house');
      const pronouns = previous!.learningSteps.find((step) => step.id === 'tea-people')!.vocabulary!;
      for (const word of pronouns) taught.add(word.text);
    }
    if (lesson.id === 'weather-pavilion-1-1') {
      const supply = getLessonDefinition(lesson.prerequisiteLessonIds[0]!, 1)!;
      const notice = getLessonDefinition(supply.prerequisiteLessonIds[0]!, 2)!;
      expect(notice.chapterId).toBe('notice-board');
      for (const word of notice.learningSteps.flatMap((step) => step.vocabulary ?? [])) taught.add(word.text);
    }
    const script = (id: string) => {
      const [, chapter, index] = id.split(':');
      expect(lesson.learningSteps.some(s => s.vocabulary?.some(w => w.audioId.startsWith('dialogue:' + chapter + ':')))).toBe(true);
      const text = scripts[chapter!]![Number(index) - 1]?.[1];
      expect(text, id).toBeTruthy();
      return text!;
    };
    const checkText = (source: string, names: string[] = []) => {
      const allowed = [...taught, ...names].sort((a, b) => b.length - a.length);
      for (const run of source.match(/\p{Script=Han}+/gu) ?? []) {
        let rest = run;
        while (rest) {
          const word = allowed.find((token) => rest.startsWith(token));
          expect(word, lesson.id + ': untaught ' + rest + ' in ' + source).toBeTruthy();
          rest = rest.slice(word!.length);
        }
      }
    };
    const checkQuestion = (q: LessonQuestionDefinition) => {
      if ('number' in q) throw new Error('Expected contextual question');
      if (q.audioId) checkText(script(q.audioId), lesson.chapterId === 'introductions' ? properNames : []);
      if (q.notice) checkText(q.notice.heading + q.notice.detail);
      if (q.reading) {
        checkText('名字' + q.reading.name, [q.reading.name]);
        if (q.reading.age) checkText('年龄' + q.reading.age);
        if (q.reading.country) checkText('国籍' + q.reading.country);
      }
      for (const choice of q.choices) checkText(choice.label, q.reading ? [q.reading.name] : []);
    };
    for (const step of lesson.learningSteps) {
      expect(step.vocabulary?.length ?? 0).toBeLessThanOrEqual(2);
      for (const word of step.vocabulary ?? []) taught.add(word.text);
      for (const line of step.lines ?? []) {
        expect(script(line.audioId)).toBe(line.text);
        checkText(line.text, lesson.chapterId === 'introductions' ? properNames : []);
      }
      if (step.notice) checkText(step.notice.heading + step.notice.detail);
      if (step.reading?.age) checkText('年龄' + step.reading.age);
      if (step.reading?.country) checkText('国籍' + step.reading.country);
      if (step.practice) checkQuestion(step.practice);
    }
    for (const correction of lesson.corrections) {
      for (const step of correction.steps) {
        if (step.notice) checkText(step.notice.heading + step.notice.detail);
        if (step.practice) checkQuestion(step.practice);
        for (const line of step.lines ?? []) checkText(script(line.audioId), lesson.chapterId === 'introductions' ? properNames : []);
      }
      checkQuestion(correction.question);
    }
    for (const question of [...lesson.quiz, ...lesson.reviews]) checkQuestion(question);
  }
});

it('matches each school level to its spoken or printed Chinese study skill while keeping School Yard unlocked', () => {
  const lesson = getLessonDefinition('classroom-1-2', 1);
  expect(lesson?.prerequisiteLessonIds).toEqual(['classroom-1-1']);
  expect(getLessonDefinition('school-yard-1-1', 1)?.prerequisiteLessonIds).toEqual(lesson!.prerequisiteLessonIds);
  const schools: Record<string, string> = { elementary: '小学', middle: '中学', university: '大学' };
  const skills = { 'speak': '说汉语', 'read': '读汉字', 'writ': '写汉字' };
  const stimuli = new Set<string>();
  for (const q of [...lesson!.learningSteps.flatMap((s) => s.practice ? [s.practice] : []), ...lesson!.quiz,
    ...lesson!.corrections.map((c) => c.question), ...lesson!.reviews]) {
    if ('number' in q) throw new Error('Expected a class studies question');
    expect(q.choices.map((c) => c.label).sort()).toEqual(['Elementary school', 'Middle school', 'University']);
    const schoolForm = schools[q.correctChoiceId!];
    const skillForm = Object.entries(skills).find(([key]) => q.prompt.toLowerCase().includes(key))![1];
    if (q.audioId) {
      const script = scripts['class-studies']![Number(q.audioId.split(':').at(-1)) - 1]![1];
      const pairs = [...script.matchAll(/(小学|中学|大学)学习(说汉语|读汉字|写汉字)/gu)];
      expect(pairs).toHaveLength(2);
      expect(new Set(pairs.map((m) => m[1])).size).toBe(2);
      expect(new Set(pairs.map((m) => m[2])).size).toBe(2);
      expect(pairs.find((m) => m[2] === skillForm)?.[1]).toBe(schoolForm);
      stimuli.add('hear/' + script);
    } else {
      const rows = q.notice!.detail.split('\n').map((line) => line.split('　'));
      expect(rows.map(([s]) => s).sort()).toEqual(Object.values(schools).sort());
      expect(rows.map(([, sk]) => sk!.slice(1)).sort()).toEqual(Object.values(skills).sort());
      expect(rows.filter(([, sk]) => sk === '会' + skillForm).map(([s]) => s)).toEqual([schoolForm]);
      stimuli.add('read/' + q.notice!.detail);
    }
  }
  expect(stimuli.size).toBe(8);
});

it('grades spoken weekend plans and written invitations while keeping Classroom unlocked', () => {
  const lesson = getLessonDefinition('garden-1-2', 1);
  expect(lesson?.prerequisiteLessonIds).toEqual(['garden-1-1']);
  expect(getLessonDefinition('classroom-1-1', 1)?.prerequisiteLessonIds).toEqual(lesson!.prerequisiteLessonIds);
  const actions: Record<string, RegExp> = { movie: /去看电影/u, music: /听歌/u, play: /去玩/u };
  const stimuli = new Set<string>();
  for (const q of [...lesson!.learningSteps.flatMap((s) => s.practice ? [s.practice] : []), ...lesson!.quiz,
    ...lesson!.corrections.map((c) => c.question), ...lesson!.reviews]) {
    if ('number' in q) throw new Error('Expected a garden plans question');
    expect(q.choices.map((c) => c.label).sort()).toEqual(['Go play', 'Listen to songs', 'Watch a movie']);
    if (q.audioId) {
      const script = scripts['garden-plans']![Number(q.audioId.split(':').at(-1)) - 1]![1];
      const sundayInvite = script.match(/星期天我们([^，。！？]+)吧/u)?.[1];
      expect(sundayInvite, script).toBeTruthy();
      const matched = Object.entries(actions).filter(([, re]) => re.test(sundayInvite!));
      expect(matched.map(([id]) => id), script).toEqual([q.correctChoiceId]);
      stimuli.add('hear/' + script);
    } else {
      const text = q.notice!.detail;
      const matched = Object.entries(actions).filter(([, re]) => re.test(text));
      expect(matched.map(([id]) => id), text).toEqual([q.correctChoiceId]);
      stimuli.add('read/' + text);
    }
  }
  expect(stimuli.size).toBe(8);
});

it('grades spoken medical advice and care notes while keeping Garden unlocked', () => {
  const lesson = getLessonDefinition('clinic-1-2', 1);
  expect(lesson?.prerequisiteLessonIds).toEqual(['clinic-1-1']);
  expect(getLessonDefinition('garden-1-1', 1)?.prerequisiteLessonIds).toEqual(lesson!.prerequisiteLessonIds);
  const advice: Record<string, string> = { doctor: '去看病', sleep: '多睡觉', water: '多喝水' };
  const stimuli = new Set<string>();
  for (const q of [...lesson!.learningSteps.flatMap((s) => s.practice ? [s.practice] : []), ...lesson!.quiz,
    ...lesson!.corrections.map((c) => c.question), ...lesson!.reviews]) {
    if ('number' in q) throw new Error('Expected a clinic care question');
    expect(q.choices.map((c) => c.label).sort()).toEqual(['Drink more water', 'Get more sleep', 'See a doctor']);
    const source = q.notice?.detail ?? scripts['clinic-care']![Number(q.audioId!.split(':').at(-1)) - 1]![1];
    const matches = Object.entries(advice).filter(([, phrase]) => source.includes(phrase));
    expect(matches.map(([id]) => id), source).toEqual([q.correctChoiceId]);
    stimuli.add(q.skill + '/' + source);
  }
  expect(stimuli.size).toBe(8);
});

it('grades spoken purchase intentions and store-board stock status while keeping Clinic unlocked', () => {
  const lesson = getLessonDefinition('market-1-2', 1);
  expect(lesson?.prerequisiteLessonIds).toEqual(['market-1-1']);
  expect(getLessonDefinition('clinic-1-1', 1)?.prerequisiteLessonIds).toEqual(lesson!.prerequisiteLessonIds);
  const goods: Record<string, string> = { clothes: '衣服', fruit: '水果', phone: '手机' };
  const statuses = { 'very cheap': '有　很便宜', 'too expensive': '有　太贵了', 'out of stock': '没有卖' };
  const stimuli = new Set<string>();
  for (const q of [...lesson!.learningSteps.flatMap((s) => s.practice ? [s.practice] : []), ...lesson!.quiz,
    ...lesson!.corrections.map((c) => c.question), ...lesson!.reviews]) {
    if ('number' in q) throw new Error('Expected a market shopping question');
    expect(q.choices.map((c) => c.label).sort()).toEqual(['Clothes', 'Fruit', 'Phone']);
    const target = goods[q.correctChoiceId!];
    if (q.audioId) {
      const script = scripts['market-shopping']![Number(q.audioId.split(':').at(-1)) - 1]![1];
      const wanted = script.match(/我想买(衣服|水果|手机)/u)?.[1];
      const rejected = script.match(/(?:(衣服|水果|手机)太贵了，我不买|没有(衣服|水果|手机)卖)/u);
      const skipped = rejected?.[1] ?? rejected?.[2];
      expect(wanted, script).toBe(target);
      expect(skipped, script).toBeTruthy();
      expect(skipped).not.toBe(wanted);
      stimuli.add('hear/' + script);
    } else {
      const status = Object.entries(statuses).find(([label]) => q.prompt.includes(label))![1];
      const rows = q.notice!.detail.split('\n').map((line) => {
        const idx = line.indexOf('　');
        return [line.slice(0, idx), line.slice(idx + 1)];
      });
      expect(rows.map(([item]) => item).sort()).toEqual(Object.values(goods).sort());
      expect(rows.map(([, state]) => state).sort()).toEqual(Object.values(statuses).sort());
      expect(rows.filter(([, state]) => state === status)).toEqual([[target, status]]);
      stimuli.add('read/' + q.notice!.detail);
    }
  }
  expect(stimuli.size).toBe(8);
});

it('matches each travel mode to its destination while keeping Market unlocked', () => {
  const lesson = getLessonDefinition('village-station-1-2', 1);
  expect(lesson?.prerequisiteLessonIds).toEqual(['village-station-1-1']);
  expect(getLessonDefinition('market-1-1', 1)?.prerequisiteLessonIds).toEqual(lesson!.prerequisiteLessonIds);
  const destinations: Record<string, string> = { school: '学校', hospital: '医院', home: '家' };
  const modes = { 'by car': '开车', 'by taxi': '坐出租车', 'by train': '坐火车' };
  const stimuli = new Set<string>();
  for (const q of [...lesson!.learningSteps.flatMap((s) => s.practice ? [s.practice] : []), ...lesson!.quiz,
    ...lesson!.corrections.map((c) => c.question), ...lesson!.reviews]) {
    if ('number' in q) throw new Error('Expected a station trips question');
    expect(q.choices.map((c) => c.label).sort()).toEqual(['Home', 'Hospital', 'School']);
    const destForm = destinations[q.correctChoiceId!];
    const modeForm = Object.entries(modes).find(([label]) => q.prompt.includes(label))![1];
    if (q.audioId) {
      const script = scripts['station-trips']![Number(q.audioId.split(':').at(-1)) - 1]![1];
      const legs = [...script.matchAll(/(开车|坐出租车|坐火车)[去来回](学校|医院|家)/gu)];
      expect(legs).toHaveLength(2);
      expect(new Set(legs.map((m) => m[1])).size).toBe(2);
      expect(new Set(legs.map((m) => m[2])).size).toBe(2);
      expect(legs.find((m) => m[1] === modeForm)?.[2]).toBe(destForm);
      stimuli.add('hear/' + script);
    } else {
      const rows = q.notice!.detail.split('\n').map((line) => line.split('　'));
      expect(rows.map(([m]) => m).sort()).toEqual(Object.values(modes).sort());
      expect(rows.map(([, d]) => d!.slice(1)).sort()).toEqual(Object.values(destinations).sort());
      expect(rows.filter(([m]) => m === modeForm).map(([, d]) => d!.slice(1))).toEqual([destForm]);
      stimuli.add('read/' + q.notice!.detail);
    }
  }
  expect(stimuli.size).toBe(8);
});

it('matches each spoken cooking plan and daily meal card while keeping Village Station unlocked', () => {
  const lesson = getLessonDefinition('tea-house-1-2', 1);
  expect(lesson?.prerequisiteLessonIds).toEqual(['tea-house-1-1']);
  expect(getLessonDefinition('village-station-1-1', 1)?.prerequisiteLessonIds).toEqual(lesson!.prerequisiteLessonIds);
  const meals: Record<string, string> = { breakfast: '早饭', lunch: '午饭', dinner: '晚饭' };
  const dishes = { eggs: '鸡蛋', rice: '米饭', 'cooked dishes': '菜' };
  const stimuli = new Set<string>();
  for (const q of [...lesson!.learningSteps.flatMap((s) => s.practice ? [s.practice] : []), ...lesson!.quiz,
    ...lesson!.corrections.map((c) => c.question), ...lesson!.reviews]) {
    if ('number' in q) throw new Error('Expected a daily meals question');
    expect(q.choices.map((c) => c.label).sort()).toEqual(['Breakfast', 'Dinner', 'Lunch']);
    const mealForm = meals[q.correctChoiceId!];
    const dishForm = Object.entries(dishes).find(([label]) => q.prompt.includes(label))![1];
    if (q.audioId) {
      const script = scripts['tea-meals']![Number(q.audioId.split(':').at(-1)) - 1]![1];
      const pairs = [...script.matchAll(/(早饭|午饭|晚饭)吃(鸡蛋|米饭|菜)/gu)];
      expect(pairs).toHaveLength(2);
      expect(new Set(pairs.map((m) => m[1])).size).toBe(2);
      expect(new Set(pairs.map((m) => m[2])).size).toBe(2);
      expect(pairs.find((m) => m[2] === dishForm)?.[1]).toBe(mealForm);
      stimuli.add('hear/' + script);
    } else {
      const rows = q.notice!.detail.split('\n').map((line) => line.split('　'));
      expect(rows.map(([m]) => m).sort()).toEqual(Object.values(meals).sort());
      expect(rows.map(([, d]) => d).sort()).toEqual(Object.values(dishes).sort());
      expect(rows.filter(([, d]) => d === dishForm)).toEqual([[mealForm, dishForm]]);
      stimuli.add('read/' + q.notice!.detail);
    }
  }
  expect(stimuli.size).toBe(8);
});

it('grades spoken and written guest requests and feelings while keeping Tea House unlocked', () => {
  const lesson = getLessonDefinition('welcome-pavilion-1-2', 1);
  expect(lesson?.prerequisiteLessonIds).toEqual(['welcome-pavilion-1-1']);
  expect(getLessonDefinition('tea-house-1-1', 1)?.prerequisiteLessonIds).toEqual(lesson!.prerequisiteLessonIds);
  const stimuli = new Set<string>();
  for (const q of [...lesson!.learningSteps.flatMap((s) => s.practice ? [s.practice] : []), ...lesson!.quiz,
    ...lesson!.corrections.map((c) => c.question), ...lesson!.reviews]) {
    if ('number' in q) throw new Error('Expected a guest request question');
    expect(q.choices.map((c) => c.label).sort()).toEqual(['Feels happy', 'Is busy', 'Make a phone call']);
    const source = q.notice?.detail ?? scripts['welcome-requests']![Number(q.audioId!.split(':').at(-1)) - 1]![1];
    if (q.correctChoiceId === 'call') {
      expect(source).toContain('可以打电话');
      expect(source).not.toContain('不打电话');
    } else if (q.correctChoiceId === 'happy') {
      expect(source).toContain('很高兴');
    } else if (q.correctChoiceId === 'busy') {
      expect(source).toContain('很忙');
      expect(source).not.toContain('不忙');
    } else {
      throw new Error('Unexpected choice: ' + q.correctChoiceId);
    }
    stimuli.add(q.skill + '/' + source);
  }
  expect(stimuli.size).toBe(8);
});

it('grades the liked place in speech and the requested quality on each village guide card', () => {
  const lesson = getLessonDefinition('village-gate-1-2', 1);
  expect(lesson?.prerequisiteLessonIds).toEqual(['village-gate-1-1']);
  expect(getLessonDefinition('welcome-pavilion-1-1', 1)?.prerequisiteLessonIds).toEqual(lesson!.prerequisiteLessonIds);
  const places: Record<string, string> = { shop: '商店', restaurant: '饭店', cinema: '电影院' };
  const qualities = { pretty: '很漂亮', new: '很新', good: '很好' };
  const stimuli = new Set<string>();
  for (const q of [...lesson!.learningSteps.flatMap((s) => s.practice ? [s.practice] : []), ...lesson!.quiz,
    ...lesson!.corrections.map((c) => c.question), ...lesson!.reviews]) {
    if ('number' in q) throw new Error('Expected a village places question');
    const target = places[q.correctChoiceId!];
    expect(q.choices.map((c) => c.label).sort()).toEqual(['Cinema', 'Restaurant', 'Shop']);
    if (q.audioId) {
      const script = scripts['gate-places']![Number(q.audioId.split(':').at(-1)) - 1]![1];
      const liked = script.match(/(?<!不)喜欢(商店|饭店|电影院)/u)?.[1];
      const disliked = script.match(/不喜欢(商店|饭店|电影院)/u)?.[1];
      expect(liked, script).toBe(target);
      expect(disliked, script).toBeTruthy();
      expect(disliked).not.toBe(liked);
      stimuli.add(script);
    } else {
      const feature = Object.entries(qualities).find(([word]) => q.prompt.includes(word))![1];
      const rows = q.notice!.detail.split('\n').map((line) => line.split('　'));
      expect(rows.map(([place]) => place).sort()).toEqual(Object.values(places).sort());
      expect(rows.map(([, desc]) => desc).sort()).toEqual(Object.values(qualities).sort());
      expect(rows.filter(([, desc]) => desc === feature)).toEqual([[target, feature]]);
      stimuli.add(q.prompt + '/' + q.notice!.detail);
    }
  }
  expect(stimuli.size).toBe(8);
});

it('requires both day and precipitation across all eight rain and snow forecasts', () => {
  const lesson = getLessonDefinition('weather-pavilion-1-2', 1);
  expect(lesson?.prerequisiteLessonIds).toEqual(['weather-pavilion-1-1']);
  expect(getLessonDefinition('village-gate-1-1', 1)?.prerequisiteLessonIds).toEqual(lesson!.prerequisiteLessonIds);
  const hearing = new Set<string>();
  const reading = new Set<string>();
  for (const q of [...lesson!.learningSteps.flatMap((s) => s.practice ? [s.practice] : []), ...lesson!.quiz,
    ...lesson!.corrections.map((c) => c.question), ...lesson!.reviews]) {
    if ('number' in q) throw new Error('Expected a precipitation question');
    const source = q.notice?.detail ?? scripts['weather-rain']![Number(q.audioId!.split(':').at(-1)) - 1]![1];
    const day = source.startsWith('今天') ? 'Today' : source.startsWith('明天') ? 'Tomorrow' : null;
    const weather = /(?<!不)下雨/u.test(source) ? 'rain' : /(?<!不)下雪/u.test(source) ? 'snow' : null;
    expect(day, source).toBeTruthy();
    expect(weather, source).toBeTruthy();
    expect(source).toContain(weather === 'rain' ? '不下雪' : '不下雨');
    const label = `${day} · ${weather}`;
    expect(q.choices.map((c) => c.label).sort()).toEqual(['Today · rain', 'Today · snow', 'Tomorrow · rain', 'Tomorrow · snow']);
    expect(q.choices.find((c) => c.id === q.correctChoiceId)?.label).toBe(label);
    (q.audioId ? hearing : reading).add(label);
  }
  expect([hearing.size, reading.size]).toEqual([4, 4]);
});

it('requires both size and item across all eight stall requests and labels', () => {
  const lesson = getLessonDefinition('supply-stall-1-2', 1);
  expect(lesson?.prerequisiteLessonIds).toEqual(['supply-stall-1-1']);
  const hearing = new Set<string>();
  const reading = new Set<string>();
  for (const q of [...lesson!.learningSteps.flatMap(s => s.practice ?? []), ...lesson!.quiz,
    ...lesson!.corrections.map(c => c.question), ...lesson!.reviews]) {
    if ('number' in q) throw new Error('Expected a size question');
    const source = q.notice?.detail ?? scripts['stall-sizes']![Number(q.audioId!.split(':').at(-1)) - 1]![1];
    const match = source.match(/(大|小)(书包|杯子)/u);
    expect(match, source).toBeTruthy();
    const label = (match![1] === '大' ? 'Large ' : 'Small ') + (match![2] === '书包' ? 'schoolbag' : 'cup');
    expect(q.choices.map(c => c.label).sort()).toEqual(['Large cup', 'Large schoolbag', 'Small cup', 'Small schoolbag']);
    expect(q.choices.find(c => c.id === q.correctChoiceId)?.label).toBe(label);
    (q.audioId ? hearing : reading).add(label);
  }
  expect([hearing.size, reading.size]).toEqual([4, 4]);
});

it('requires both the posted or spoken hour and the class venue', () => {
  const lesson = getLessonDefinition('notice-board-1-2', 1);
  expect(lesson?.prerequisiteLessonIds).toEqual(['notice-board-1-1']);
  expect(getLessonDefinition('supply-stall-1-1', 1)?.prerequisiteLessonIds).toEqual(lesson!.prerequisiteLessonIds);
  const stimuli = new Set<string>();
  for (const q of [...lesson!.learningSteps.flatMap(step => step.practice ?? []), ...lesson!.quiz, ...lesson!.corrections.map(c => c.question), ...lesson!.reviews]) {
    if ('number' in q) throw new Error('Expected a class notice');
    const source = q.notice?.detail ?? scripts['class-location']![Number(q.audioId!.split(':').at(-1)) - 1]![1];
    const hour = ['一点', '两点', '三点'].findIndex(word => source.includes(word)) + 1;
    const place = source.includes('学校') ? 'School' : 'Bookshop';
    expect(source).toMatch(/学校|书店/u);
    expect(hour).toBeGreaterThan(0);
    const answer = q.choices.find(c => c.id === q.correctChoiceId)!;
    expect(answer.label).toBe(hour + ' PM · ' + place);
    expect(q.choices.some(c => c.hour === hour && c.label !== answer.label)).toBe(true);
    expect(q.choices.some(c => c.hour !== hour && c.label.endsWith(place))).toBe(true);
    stimuli.add(source);
  }
  expect(stimuli.size).toBe(8);
});

it('grades the family member at the requested distance in each independent introduction', () => {
  const family = getLessonDefinition('introductions-1-4', 1);
  expect(family?.prerequisiteLessonIds).toEqual(['introductions-1-3']);
  const labels: Record<string, string> = { 爸爸: 'Dad', 妈妈: 'Mom', 哥哥: 'Older brother', 姐姐: 'Older sister', 弟弟: 'Younger brother', 妹妹: 'Younger sister' };
  const stimuli = new Set<string>();
  for (const q of [...family!.learningSteps.flatMap(s => s.practice ?? []), ...family!.quiz, ...family!.corrections.map(c => c.question), ...family!.reviews]) {
    if ('number' in q) throw new Error('Expected family question');
    const words = q.notice?.detail ?? scripts['school-family']![Number(q.audioId!.split(':').at(-1)) - 1]![1];
    const relatives = [...words.matchAll(/([这那])是我的(爸爸|妈妈|哥哥|姐姐|弟弟|妹妹)/gu)];
    expect(relatives).toHaveLength(2);
    const target = q.prompt.includes('nearby') ? '这' : '那';
    const kin = relatives.find(match => match[1] === target)![2]!;
    expect(q.choices.find(c => c.id === q.correctChoiceId)?.label).toBe(labels[kin]);
    for (const [, , relative] of relatives) expect(q.choices.map(c => c.label)).toContain(labels[relative!]);
    stimuli.add(words);
  }
  expect(stimuli.size).toBe(8);
});

it('uses the stated country for every school nationality question and distinct examples at each assessment', () => {
  const lesson = getLessonDefinition('introductions-1-3', 1);
  expect(lesson?.prerequisiteLessonIds).toEqual(['introductions-1-2']);
  const countries = { '中国': 'China', '英国': 'United Kingdom', '美国': 'United States', '印度尼西亚': 'Indonesia' };
  const examples = new Set<string>();
  for (const q of [...lesson!.learningSteps.flatMap(s => s.practice ?? []), ...lesson!.quiz, ...lesson!.corrections.map(c => c.question), ...lesson!.reviews]) {
    if ('number' in q) throw new Error('Expected a nationality question');
    const stimulus = q.reading?.country ?? scripts['school-country']![Number(q.audioId!.split(':').at(-1)) - 1]![1];
    const form = q.reading ? stimulus : stimulus.match(/我是(.+)人。$/u)?.[1];
    const label = countries[form as keyof typeof countries];
    expect(label).toBeTruthy();
    expect(q.choices.find(choice => choice.id === q.correctChoiceId)?.label).toBe(label);
    examples.add(q.skill + '/' + stimulus);
  }
  expect(examples.size).toBe(8);
});

it('offers age after either name edition and keeps Notice Board accessible', () => {
  const age = getLessonDefinition('introductions-1-2', 1);
  expect(age?.prerequisiteLessonIds).toEqual(['introductions-1-1']);
  expect(getLessonDefinition('notice-board-1-1', 2)?.prerequisiteLessonIds).toEqual(age!.prerequisiteLessonIds);
  for (const version of [1, 2]) expect(getLessonDefinition('introductions-1-1', version)).toBeTruthy();
  const numbers = { 六: 6, 七: 7, 八: 8, 九: 9, 十: 10 };
  for (const q of [...age!.learningSteps.flatMap(s => s.practice ?? []), ...age!.quiz, ...age!.corrections.map(c => c.question), ...age!.reviews]) {
    if ('number' in q) throw new Error('Expected an age question');
    const stimulus = q.reading?.age ?? scripts['school-age']![Number(q.audioId!.split(':').at(-1)) - 1]![1];
    const glyph = Object.keys(numbers).find(key => stimulus.includes(key)) as keyof typeof numbers;
    const correct = numbers[glyph];
    expect(q.choices.find(c => c.id === q.correctChoiceId)?.label).toBe(String(correct));
    if (q.reading) {
      expect(q.reading.number).not.toBe(correct);
      expect(q.choices.map(c => c.label)).toContain(String(q.reading.number));
    }
  }
});

it('teaches the supply stall after Notice Board and offers fresh orders for both skills', () => {
  const lesson = courseLessons.find((item) => item.chapterId === 'supply-stall');
  expect(lesson?.prerequisiteLessonIds).toEqual(['notice-board-1-1']);
  expect(lesson?.learningSteps.flatMap((step) => step.vocabulary?.map((word) => word.text) ?? [])).toContain('书');
  expect(lesson?.quiz.map((question) => question.skill).sort()).toEqual(['hear', 'recognize']);
  for (const question of [...lesson!.reviews, ...lesson!.quiz, ...lesson!.corrections.map((item) => item.question)]) {
    expect(getLessonQuestion(question.id)).toBe(question);
  }
});

it('opens Weather after Supply Stall and tests both day and temperature', () => {
  const lesson = courseLessons.find((item) => item.chapterId === 'weather-pavilion');
  expect(lesson?.prerequisiteLessonIds).toEqual(['supply-stall-1-1']);
  expect(lesson!.learningSteps.flatMap((step) => step.vocabulary?.map((word) => word.text) ?? [])).toEqual(['天气', '很', '冷', '热']);
  for (const q of [...lesson!.quiz, ...lesson!.reviews, ...lesson!.corrections.map((item) => item.question)]) {
    const [day, condition] = q.correctChoiceId!.split('-');
    expect(q.choiceIds).toContain((day === 'today' ? 'tomorrow' : 'today') + '-' + condition);
    expect(q.choiceIds).toContain(day + '-' + (condition === 'hot' ? 'cold' : 'hot'));
    expect(getLessonQuestion(q.id)).toEqual(q);
  }
});

it('teaches place names and location words before issuing gate directions', () => {
  const gate = courseLessons.find((item) => item.chapterId === 'village-gate');
  expect(gate?.prerequisiteLessonIds).toEqual(['weather-pavilion-1-1']);
  expect(gate!.learningSteps.flatMap((step) => step.vocabulary?.map((word) => word.text) ?? []))
    .toEqual(['学校', '超市', '这里', '那里', '在', '哪儿']);
  for (const q of [...gate!.quiz, ...gate!.reviews, ...gate!.corrections.map((item) => item.question)]) {
    expect(getLessonQuestion(q.id)).toBe(q);
    if (!('notice' in q) || !q.notice) continue;
    const target = q.prompt.includes('school') ? '学校' : '超市';
    expect(q.notice.detail).toContain(q.correctChoiceId === 'left' ? '← ' + target : target + ' →');
  }
});

it('teaches both sides of each polite exchange before scoring a reply', () => {
  const lesson = courseLessons.find((item) => item.chapterId === 'welcome-pavilion');
  expect(lesson?.prerequisiteLessonIds).toEqual(['village-gate-1-1']);
  expect(lesson!.learningSteps.flatMap((step) => step.vocabulary?.map((word) => word.text) ?? []))
    .toEqual(['你好', '再见', '谢谢', '不客气', '对不起', '没关系']);
  const replies: Record<string, string> = { '你好': '你好', '再见': '再见', '谢谢': '不客气', '对不起': '没关系' };
  for (const q of [...lesson!.learningSteps.flatMap((s) => s.practice ? [s.practice] : []),
    ...lesson!.quiz, ...lesson!.corrections.map((c) => c.question), ...lesson!.reviews]) {
    if ('number' in q) throw new Error('Expected a polite exchange');
    const text = q.audioId ? scripts['welcome-pavilion']![Number(q.audioId.split(':').at(-1)) - 1]![1] : q.notice!.detail;
    expect(q.choices.find((c) => c.id === q.correctChoiceId)?.label).toBe(replies[text.replace(/[。！]/gu, '')]);
  }
});

it('requires both food and drink to fill each Tea House tray', () => {
  const tea = courseLessons.find((lesson) => lesson.chapterId === 'tea-house');
  expect(tea?.prerequisiteLessonIds).toEqual(['welcome-pavilion-1-1']);
  const steps = [...tea!.learningSteps, ...tea!.corrections.flatMap((round) => round.steps)];
  for (const q of [...steps.flatMap((s) => s.practice ? [s.practice] : []), ...tea!.quiz,
    ...tea!.corrections.map((round) => round.question), ...tea!.reviews]) {
    if ('number' in q) throw new Error('Expected a tea tray');
    const text = q.audioId ? scripts['tea-house']![Number(q.audioId.split(':').at(-1)) - 1]![1] : q.notice!.detail;
    expect(q.correctChoiceId).toBe([text.includes('苹果') ? 'apple' : 'bread', text.includes('茶') ? 'tea' : 'water'].join('-'));
    expect(q.choiceIds.slice().sort()).toEqual(['apple-tea', 'apple-water', 'bread-tea', 'bread-water']);
  }
});

it('grades the requested leg of a station journey and the requested departure on a ticket', () => {
  const station = courseLessons.find((lesson) => lesson.chapterId === 'village-station');
  expect(station?.prerequisiteLessonIds).toEqual(['tea-house-1-1']);
  const steps = [...station!.learningSteps, ...station!.corrections.flatMap((round) => round.steps)];
  for (const q of [...steps.flatMap((s) => s.practice ? [s.practice] : []), ...station!.quiz,
    ...station!.corrections.map((round) => round.question), ...station!.reviews]) {
    if ('number' in q) throw new Error('Expected a travel question');
    if (q.audioId) {
      const script = scripts['village-station']![Number(q.audioId.split(':').at(-1)) - 1]![1];
      const leg = script.split('，').find((part) => part.includes(q.prompt.includes('morning') ? '上午' : '下午'))!;
      const vehicle = Object.entries({ train: '火车', plane: '飞机', taxi: '出租车' }).find(([, form]) => leg.includes(form));
      expect(vehicle?.[0]).toBe(q.correctChoiceId);
    } else {
      const service = q.prompt.includes('train') ? '火车' : '飞机';
      const departure = q.notice!.detail.split('\n').find((line) => line.includes(service))!;
      const hour = ['一点', '两点', '三点'].findIndex((word) => departure.includes(word)) + 1;
      expect(hour).toBeGreaterThan(0);
      expect(q.correctChoiceId).toBe('hour-' + hour);
    }
    expect(new Set(q.choiceIds).size).toBe(3);
  }
});

it('matches the named market product to its spoken price and the printed price to its product', () => {
  const market = courseLessons.find((lesson) => lesson.chapterId === 'market');
  expect(market?.prerequisiteLessonIds).toEqual(['village-station-1-1']);
  const products = { milk: '牛奶', bread: '面包', cup: '杯子' };
  const amounts = { 3: '三', 5: '五', 8: '八' };
  const steps = [...market!.learningSteps, ...market!.corrections.flatMap((round) => round.steps)];
  for (const q of [...steps.flatMap((s) => s.practice ? [s.practice] : []), ...market!.quiz, ...market!.reviews,
    ...market!.corrections.map((round) => round.question)]) {
    if ('number' in q) throw new Error('Expected a market price question');
    if (q.audioId) {
      const script = scripts.market![Number(q.audioId.split(':').at(-1)) - 1]![1];
      expect(Object.values(products).filter((product) => script.includes(product))).toHaveLength(2);
      expect(Object.values(amounts).filter((amount) => script.includes(amount + '块'))).toHaveLength(2);
      const form = Object.entries(products).find(([item]) => q.prompt.includes(item))![1];
      const amount = Object.entries(amounts).find(([, num]) => script.includes(form + num + '块'))![0];
      expect(q.correctChoiceId).toBe('yuan-' + amount);
    } else {
      const rows = q.notice!.detail.split('\n');
      expect(rows).toHaveLength(3);
      for (const form of Object.values(products)) expect(rows.filter((row) => row.startsWith(form))).toHaveLength(1);
      for (const num of Object.values(amounts)) expect(rows.filter((row) => row.endsWith(num + '元'))).toHaveLength(1);
      const amount = Object.entries(amounts).find(([price]) => q.prompt.includes(price + ' yuan'))![1];
      const line = rows.find((row) => row.endsWith(amount + '元'))!;
      expect(Object.entries(products).find(([, form]) => line.startsWith(form))?.[0]).toBe(q.correctChoiceId);
    }
    expect(new Set(q.choiceIds).size).toBe(3);
  }
});

it('grades the speaker’s own wish and the requested time on each clinic note', () => {
  const clinic = courseLessons.find((lesson) => lesson.chapterId === 'clinic');
  expect(clinic?.prerequisiteLessonIds).toEqual(['market-1-1']);
  const steps = [...clinic!.learningSteps, ...clinic!.corrections.flatMap((round) => round.steps)];
  const actions = { doctor: '看医生', rest: '休息', water: '喝水' };
  for (const q of [...steps.flatMap((s) => s.practice ? [s.practice] : []), ...clinic!.quiz,
    ...clinic!.corrections.map((round) => round.question), ...clinic!.reviews]) {
    if ('number' in q) throw new Error('Expected a clinic question');
    let answer: string | undefined;
    if (q.audioId) {
      const script = scripts.clinic![Number(q.audioId.split(':').at(-1)) - 1]![1];
      answer = script.match(/我想(.+?)。/u)?.[1];
      expect(script.match(/你想(.+?)吗/u)?.[1]).not.toBe(answer);
    } else {
      const period = q.prompt.includes('morning') ? '上午' : '下午';
      const rows = q.notice!.detail.split('\n');
      expect(rows).toHaveLength(2);
      answer = rows.find((row) => row.startsWith(period))?.slice(2).trim();
    }
    expect(Object.entries(actions).find(([, form]) => form === answer)?.[0]).toBe(q.correctChoiceId);
    expect(new Set(q.choiceIds)).toEqual(new Set(Object.keys(actions)));
  }
});

it('matches the named parent or both clues on each garden program', () => {
  const garden = courseLessons.find((lesson) => lesson.chapterId === 'garden');
  expect(garden?.prerequisiteLessonIds).toEqual(['clinic-1-1']);
  const activities = { book: '看书', song: '唱歌', tv: '看电视' };
  const steps = [...garden!.learningSteps, ...garden!.corrections.flatMap((round) => round.steps)];
  for (const q of [...steps.flatMap((s) => s.practice ? [s.practice] : []), ...garden!.quiz,
    ...garden!.corrections.map((round) => round.question), ...garden!.reviews]) {
    if ('number' in q) throw new Error('Expected a garden question');
    let match: string;
    if (q.audioId) {
      const clip = scripts.garden![Number(q.audioId.split(':').at(-1)) - 1]![1];
      const lines = clip.split(/[，。]/u).filter(Boolean);
      const parent = q.prompt.includes('mother') ? '妈妈' : '爸爸';
      match = lines.find((line) => line.startsWith(parent))!.slice(4);
      expect(new Set(lines.map((line) => line.slice(4))).size).toBe(2);
    } else {
      const time = q.prompt.includes('morning') ? '上午' : '下午';
      const place = q.prompt.includes('school') ? '学校' : '家';
      const rows = q.notice!.detail.split('\n').map((row) => row.trim().split(/\s+/u));
      expect(rows.filter(([t]) => t === time)).toHaveLength(2);
      expect(rows.filter(([, p]) => p === place)).toHaveLength(2);
      const target = rows.filter(([t, p]) => t === time && p === place);
      expect(target).toHaveLength(1);
      expect(new Set(rows.map((row) => row[2]))).toEqual(new Set(Object.values(activities)));
      match = target[0]![2]!;
    }
    expect(Object.entries(activities).find(([, form]) => form === match)?.[0]).toBe(q.correctChoiceId);
    expect(new Set(q.choiceIds)).toEqual(new Set(Object.keys(activities)));
  }
});

it('matches every classroom answer to the requested period or timetable slot', () => {
  const lesson = getLessonDefinition('classroom-1-1', 1);
  expect(lesson?.prerequisiteLessonIds).toEqual(['garden-1-1']);
  const subjects: Record<string, string> = { chinese: '汉语课', computer: '电脑课', writing: '写字课' };
  const steps = [...lesson!.learningSteps, ...lesson!.corrections.flatMap((c) => c.steps)];
  for (const q of [...steps.flatMap((s) => s.practice ? [s.practice] : []), ...lesson!.quiz,
    ...lesson!.corrections.map((c) => c.question), ...lesson!.reviews]) {
    if ('number' in q) throw new Error('Expected a classroom question');
    const time = q.prompt.includes('morning') ? '上午' : '下午';
    const subject = subjects[q.correctChoiceId!];
    if (q.audioId) {
      const clip = scripts.classroom![Number(q.audioId.split(':').at(-1)) - 1]![1];
      expect(clip).toContain(time + '上' + subject);
      expect(clip).toContain(time === '上午' ? '下午上' : '上午上');
    } else {
      const day = q.prompt.includes('Monday') ? '星期一' : '星期二';
      const rows = q.notice!.detail.split('\n').map((row) => row.split('　'));
      expect(rows.filter(([d]) => d === day)).toHaveLength(2);
      expect(rows.filter(([, p]) => p === time)).toHaveLength(2);
      expect(rows.filter(([d, p]) => d === day && p === time)).toEqual([[day, time, subject]]);
    }
  }
});

it('grades the liked dish and reads the dish paired with the requested drink', () => {
  const lesson = getLessonDefinition('festival-kitchen-1-1', 1);
  expect(lesson?.prerequisiteLessonIds).toEqual(['workshop-1-1']);
  const foods: Record<string, string> = { buns: '包子', dumplings: '饺子', noodles: '面条儿' };
  const beverages = { tea: '茶', milk: '牛奶', water: '水' };
  const steps = [...lesson!.learningSteps, ...lesson!.corrections.flatMap(({ steps }) => steps)];
  for (const q of [...steps.flatMap(({ practice }) => practice ? [practice] : []), ...lesson!.quiz,
    ...lesson!.corrections.map(({ question }) => question), ...lesson!.reviews]) {
    if ('number' in q) throw new Error('Expected a kitchen question');
    const dish = foods[q.correctChoiceId!];
    if (q.audioId) {
      const script = scripts['festival-kitchen']![Number(q.audioId.split(':').at(-1)) - 1]![1];
      expect(script.startsWith(q.prompt.includes('mother') ? '妈妈' : '爸爸')).toBe(true);
      expect(script.match(/(?<!不)喜欢吃([^，。]+)/u)?.[1]).toBe(dish);
      const rejected = script.match(/不喜欢吃([^，。]+)/u)?.[1];
      expect(Object.values(foods)).toContain(rejected);
      expect(rejected).not.toBe(dish);
    } else {
      const drink = Object.entries(beverages).find(([label]) => q.prompt.includes('with ' + label + ' '))![1];
      const rows = q.notice!.detail.split('\n').map((line) => line.split('　'));
      expect(rows.map(([food]) => food).sort()).toEqual(Object.values(foods).sort());
      expect(rows.map(([, beverage]) => beverage).sort()).toEqual(Object.values(beverages).sort());
      expect(rows.filter(([, beverage]) => beverage === drink)).toEqual([[dish, drink]]);
    }
  }
});

it('matches each workplace to the person heard or to both fields on the shift board', () => {
  const lesson = getLessonDefinition('workshop-1-1', 1);
  expect(lesson?.prerequisiteLessonIds).toEqual(['school-yard-1-1']);
  const places: Record<string, string> = { school: '学校', hospital: '医院', company: '公司' };
  const steps = [...lesson!.learningSteps, ...lesson!.corrections.flatMap(({ steps }) => steps)];
  for (const q of [...steps.flatMap(({ practice }) => practice ? [practice] : []), ...lesson!.quiz, ...lesson!.reviews,
    ...lesson!.corrections.map(({ question }) => question)]) {
    if ('number' in q) throw new Error('Expected a Workshop question');
    const person = q.prompt.includes('mother') ? '妈妈' : '爸爸';
    const place = places[q.correctChoiceId!];
    if (q.audioId) {
      const script = scripts.workshop![Number(q.audioId.split(':').at(-1)) - 1]![1];
      expect(script).toContain(person + '在' + place + '工作');
    } else {
      const time = q.prompt.includes('morning') ? '上午' : '下午';
      const rows = q.notice!.detail.split('\n').map((row) => row.split('　'));
      expect(rows.filter(([p]) => p === person)).toHaveLength(2);
      expect(rows.filter(([, t]) => t === time)).toHaveLength(2);
      expect(rows.filter(([p, t]) => p === person && t === time)).toEqual([[person, time, place]]);
      expect(new Set(rows.map((row) => row[2])).size).toBe(3);
    }
  }
});

it('matches yard plans to the requested person and student cards to the right activity', () => {
  const yard = getLessonDefinition('school-yard-1-1', 1);
  expect(yard?.prerequisiteLessonIds).toEqual(['classroom-1-1']);
  const activities: Record<string, string> = { book: '看书', song: '唱歌', slate: '写字' };
  const students = { elementary: '小学生', secondary: '中学生', university: '大学生' };
  const steps = [...yard!.learningSteps, ...yard!.corrections.flatMap((c) => c.steps)];
  for (const q of [...steps.flatMap((s) => s.practice ? [s.practice] : []), ...yard!.quiz, ...yard!.reviews,
    ...yard!.corrections.map((c) => c.question)]) {
    if ('number' in q) throw new Error('Expected a School Yard question');
    const activity = activities[q.correctChoiceId!];
    if (q.audioId) {
      const script = scripts['school-yard']![Number(q.audioId.split(':').at(-1)) - 1]![1];
      expect(script).toContain((q.prompt.includes('teacher') ? '老师' : '我和同学') + activity + '。');
    } else {
      const rows = q.notice!.detail.split('\n').map((row) => row.split('　'));
      expect(rows.map(([student]) => student).sort()).toEqual(Object.values(students).sort());
      expect(rows.map(([, action]) => action).sort()).toEqual(Object.values(activities).sort());
      const target = Object.entries(students).find(([level]) => q.prompt.includes(level))![1];
      expect(rows.find(([student]) => student === target)).toEqual([target, activity]);
    }
  }
});

it('matches campus routines by school-day time in speech and on the routine board', () => {
  const campus = getLessonDefinition('school-yard-1-2', 1);
  expect(campus?.prerequisiteLessonIds).toEqual(['school-yard-1-1']);
  expect(getLessonDefinition('workshop-1-1', 1)?.prerequisiteLessonIds).toEqual(['school-yard-1-1']);
  const routines: Record<string, string> = { read: '读书', talk: '说话', ask: '问问题' };
  const periods = [['early morning', '早上'], ['noon', '中午'], ['class ends', '下课']] as const;
  const steps = [...campus!.learningSteps, ...campus!.corrections.flatMap((c) => c.steps)];
  for (const q of [...steps.flatMap((s) => s.practice ? [s.practice] : []), ...campus!.quiz, ...campus!.reviews,
    ...campus!.corrections.map((c) => c.question)]) {
    if ('number' in q) throw new Error('Expected a School Yard campus question');
    const routine = routines[q.correctChoiceId!]!;
    expect(routine, q.id).toBeTruthy();
    const period = periods.find(([cue]) => q.prompt.toLowerCase().includes(cue))![1];
    if (q.audioId) {
      const script = scripts['yard-campus']![Number(q.audioId.split(':').at(-1)) - 1]![1];
      const segments = script.split(/[，。]/).filter(Boolean);
      const match = segments.find((seg) => seg.includes(period));
      expect(match, q.id + ': missing period ' + period).toBeTruthy();
      const scope = match!.includes(routine) ? match! : segments[segments.indexOf(match!) + 1] ?? '';
      expect(scope, q.id).toContain(routine);
    } else {
      const rows = q.notice!.detail.split('\n').map((row) => row.split('　'));
      expect(rows.map(([time]) => time).sort()).toEqual(['早上', '中午', '下课'].sort());
      expect(rows.map(([, action]) => action).sort()).toEqual(Object.values(routines).sort());
      expect(rows.find(([time]) => time === period)).toEqual([period, routine]);
    }
  }
});

it('matches occupations by daily work schedule in speech and on the workshop board', () => {
  const jobsLesson = getLessonDefinition('workshop-1-2', 1);
  expect(jobsLesson?.prerequisiteLessonIds).toEqual(['workshop-1-1']);
  expect(getLessonDefinition('festival-kitchen-1-1', 1)?.prerequisiteLessonIds).toEqual(['workshop-1-1']);
  const roles: Record<string, string> = { teacher: '老师', doctor: '医生', office: '公司工作' };
  const schedules = [['daytime', '白天上班三小时'], ['working right now', '现在正在上班'], ['half an hour', '半小时下班']] as const;
  const steps = [...jobsLesson!.learningSteps, ...jobsLesson!.corrections.flatMap((c) => c.steps)];
  const seen = new Set<string>();
  for (const q of [...steps.flatMap((s) => s.practice ? [s.practice] : []), ...jobsLesson!.quiz, ...jobsLesson!.reviews,
    ...jobsLesson!.corrections.map((c) => c.question)]) {
    if ('number' in q) throw new Error('Expected a Workshop jobs question');
    const role = roles[q.correctChoiceId!]!;
    expect(role, q.id).toBeTruthy();
    const cue = schedules.find(([text]) => q.prompt.toLowerCase().includes(text))![1];
    if (q.audioId) {
      const script = scripts['work-jobs']![Number(q.audioId.split(':').at(-1)) - 1]![1];
      const clauses = script.split('。').filter(Boolean);
      const match = clauses.find((clause) => clause.includes(cue));
      expect(match, q.id + ': missing schedule cue ' + cue).toBeTruthy();
      expect(match, q.id).toContain(role);
      seen.add(q.skill + '/' + script);
    } else {
      const rows = q.notice!.detail.split('\n').map((row) => row.split('　'));
      expect(rows.map(([, job]) => job).sort()).toEqual(Object.values(roles).sort());
      const match = rows.find(([slot]) => Boolean(slot?.includes(cue)));
      expect(match?.[1], q.id).toBe(role);
      seen.add(q.skill + '/' + q.prompt + '/' + q.notice!.detail);
    }
  }
  expect(seen.size).toBe(8);
});

it('matches festival dishes by year in speech and on the family banquet board', () => {
  const feast = getLessonDefinition('festival-kitchen-1-2', 1);
  expect(feast?.prerequisiteLessonIds).toEqual(['festival-kitchen-1-1']);
  const dishes: Record<string, string> = { buns: '包子', dumplings: '饺子', noodles: '面条儿' };
  const years = [['last year', '去年'], ['this year', '今年'], ['next year', '明年']] as const;
  const steps = [...feast!.learningSteps, ...feast!.corrections.flatMap((c) => c.steps)];
  const seen = new Set<string>();
  for (const q of [...steps.flatMap((s) => s.practice ? [s.practice] : []), ...feast!.quiz, ...feast!.reviews,
    ...feast!.corrections.map((c) => c.question)]) {
    if ('number' in q) throw new Error('Expected a Festival Kitchen feast question');
    const dish = dishes[q.correctChoiceId!]!;
    expect(dish, q.id).toBeTruthy();
    const year = years.find(([cue]) => q.prompt.toLowerCase().includes(cue))![1];
    if (q.audioId) {
      const script = scripts['kitchen-feast']![Number(q.audioId.split(':').at(-1)) - 1]![1];
      const clauses = script.split('。').filter(Boolean);
      const match = clauses.find((clause) => clause.includes(year));
      expect(match, q.id + ': missing year ' + year).toBeTruthy();
      expect(match, q.id).toContain(dish);
      seen.add(q.skill + '/' + script);
    } else {
      const rows = q.notice!.detail.split('\n').map((row) => row.split('　'));
      expect(rows.map(([period]) => period).sort()).toEqual(['去年', '今年', '明年'].sort());
      expect(rows.map(([, item]) => item).sort()).toEqual(Object.values(dishes).sort());
      expect(rows.find(([period]) => period === year)?.[1], q.id).toBe(dish);
      seen.add(q.skill + '/' + q.prompt + '/' + q.notice!.detail);
    }
  }
  expect(seen.size).toBe(8);
});

it('matches calendar days to timing notes in speech and on the calendar board', () => {
  const cal = getLessonDefinition('notice-board-1-3', 1);
  expect(cal?.prerequisiteLessonIds).toEqual(['notice-board-1-2']);
  const markers: Record<string, string> = { early: '早', half: '一半', late: '晚' };
  const days = [['yesterday', '昨天'], ['sunday', '星期日'], ['tomorrow', '明天']] as const;
  const steps = [...cal!.learningSteps, ...cal!.corrections.flatMap((c) => c.steps)];
  const seen = new Set<string>();
  for (const q of [...steps.flatMap((s) => s.practice ? [s.practice] : []), ...cal!.quiz, ...cal!.reviews,
    ...cal!.corrections.map((c) => c.question)]) {
    if ('number' in q) throw new Error('Expected a calendar-time question');
    const marker = markers[q.correctChoiceId!]!;
    expect(marker, q.id).toBeTruthy();
    const day = days.find(([cue]) => q.prompt.toLowerCase().includes(cue))![1];
    if (q.audioId) {
      const script = scripts['calendar-time']![Number(q.audioId.split(':').at(-1)) - 1]![1];
      const clauses = script.split('。').filter(Boolean);
      const match = clauses.find((clause) => clause.includes(day));
      expect(match, q.id + ': missing day ' + day).toBeTruthy();
      expect(match, q.id).toContain(marker);
      seen.add(q.skill + '/' + script);
    } else {
      const rows = q.notice!.detail.split('\n').map((row) => row.split('　'));
      expect(rows.map(([period]) => period).sort()).toEqual(['昨天', '星期日', '明天'].sort());
      const cell = rows.find(([period]) => period === day)?.[1] ?? '';
      expect(cell, q.id).toContain(marker);
      seen.add(q.skill + '/' + q.prompt + '/' + q.notice!.detail);
    }
  }
  expect(seen.size).toBe(8);
});

it('matches all four remaining HSK 1 completion lessons across speech and boards with 8 unique stimuli each', () => {
  const specs = [
    {
      lessonId: 'welcome-pavilion-1-3', prereq: 'welcome-pavilion-1-2', chapter: 'social-calls',
      answers: { boyfriend: '男朋友', girlfriend: '女朋友', child: '小朋友' },
      cues: [['phone', '电话'], ['home', '住家'], ['errand', '有事']],
    },
    {
      lessonId: 'village-gate-1-3', prereq: 'village-gate-1-2', chapter: 'home-directions',
      answers: { car: '车', computer: '电脑', tv: '电视' },
      cues: [['outside', '外边'], ['over here', '这边'], ['over there', '那边']],
    },
    {
      lessonId: 'market-1-3', prereq: 'market-1-2', chapter: 'shop-pets',
      answers: { clothes: '衣服', cat: '猫', dog: '狗' },
      cues: [['this shop', '这个店'], ['that shop', '那个店'], ['those items', '那些']],
    },
    {
      lessonId: 'classroom-1-3', prereq: 'classroom-1-2', chapter: 'study-senses',
      answers: { see: '看见字', hear: '听见课', rest: '睡一下休息' },
      cues: [['有的', '有的'], ['有些', '有些'], ['有点儿病', '有点儿病']],
    },
  ] as const;
  for (const spec of specs) {
    const lesson = getLessonDefinition(spec.lessonId, 1);
    expect(lesson?.prerequisiteLessonIds).toEqual([spec.prereq]);
    const steps = [...lesson!.learningSteps, ...lesson!.corrections.flatMap((c) => c.steps)];
    const seen = new Set<string>();
    for (const q of [...steps.flatMap((s) => s.practice ? [s.practice] : []), ...lesson!.quiz, ...lesson!.reviews,
      ...lesson!.corrections.map((c) => c.question)]) {
      if ('number' in q) throw new Error('Expected contextual question for ' + spec.lessonId);
      const ans = (spec.answers as Record<string, string>)[q.correctChoiceId!]!;
      expect(ans, q.id).toBeTruthy();
      const cue = spec.cues.find(([needle]) => q.prompt.toLowerCase().includes(needle.toLowerCase()))![1];
      if (q.audioId) {
        const script = scripts[spec.chapter]![Number(q.audioId.split(':').at(-1)) - 1]![1];
        const clauses = script.split('。').filter(Boolean);
        const match = clauses.find((clause) => clause.includes(cue));
        expect(match, q.id + ': missing cue ' + cue).toBeTruthy();
        expect(match, q.id).toContain(ans);
        seen.add(q.skill + '/' + script);
      } else {
        const rows = q.notice!.detail.split('\n').map((row) => row.split('　'));
        expect(rows.find(([k]) => k === cue)?.[1], q.id).toContain(ans);
        seen.add(q.skill + '/' + q.prompt + '/' + q.notice!.detail);
      }
    }
    expect(seen.size, spec.lessonId).toBe(8);
  }
});

it('verifies the unseen four-choice HSK 1 integrated mock across speech and four-row exam boards', () => {
  const mock = getLessonDefinition('hsk1-mock-1-1', 1);
  expect(mock?.prerequisiteLessonIds).toEqual(['festival-kitchen-1-1']);
  const outcomes: Record<string, string> = {
    travel: '坐火车医院', market: '商店买便宜水果', study: '大学学习汉语', feast: '家人吃饺子',
  };
  const cues = [['rainy day', '下雨'], ['tomorrow', '明天'], ['teacher', '老师'], ['friend', '朋友']] as const;
  const steps = [...mock!.learningSteps, ...mock!.corrections.flatMap((c) => c.steps)];
  const seen = new Set<string>();
  for (const q of [...steps.flatMap((s) => s.practice ? [s.practice] : []), ...mock!.quiz, ...mock!.reviews,
    ...mock!.corrections.map((c) => c.question)]) {
    if ('number' in q) throw new Error('Expected contextual question for hsk1-mock-1-1');
    expect(q.choices).toHaveLength(4);
    const ans = outcomes[q.correctChoiceId!]!;
    expect(ans, q.id).toBeTruthy();
    const cue = cues.find(([needle]) => q.prompt.toLowerCase().includes(needle))![1];
    if (q.audioId) {
      const script = scripts['hsk1-mock']![Number(q.audioId.split(':').at(-1)) - 1]![1];
      const clauses = script.split('。').filter(Boolean);
      const match = clauses.find((clause) => clause.includes(cue));
      expect(match, q.id + ': missing cue ' + cue).toBeTruthy();
      expect(match, q.id).toContain(ans);
      seen.add(q.skill + '/' + script);
    } else {
      const rows = q.notice!.detail.split('\n').map((row) => row.split('　'));
      expect(rows).toHaveLength(4);
      expect(rows.find(([k]) => k === cue)?.[1], q.id).toBe(ans);
      seen.add(q.skill + '/' + q.prompt + '/' + q.notice!.detail);
    }
  }
  expect(seen.size).toBe(8);
});

it('matches HSK 2 Cloud Harbor transit modes by direction and airport cue across speech and boards', () => {
  const tr = getLessonDefinition('hsk2-transit-2-1', 1);
  expect(tr?.prerequisiteLessonIds).toEqual(['hsk1-mock-1-1']);
  const modes: Record<string, string> = { subway: '地铁', bus: '公交车', taxi: '打车' };
  const cues = [['left side', '左边'], ['right side', '右边'], ['airport', '机场']] as const;
  const steps = [...tr!.learningSteps, ...tr!.corrections.flatMap((c) => c.steps)];
  const seen = new Set<string>();
  for (const q of [...steps.flatMap((s) => s.practice ? [s.practice] : []), ...tr!.quiz, ...tr!.reviews,
    ...tr!.corrections.map((c) => c.question)]) {
    if ('number' in q) throw new Error('Expected contextual question for hsk2-transit-2-1');
    const ans = modes[q.correctChoiceId!]!;
    expect(ans, q.id).toBeTruthy();
    const cue = cues.find(([needle]) => q.prompt.toLowerCase().includes(needle))![1];
    if (q.audioId) {
      const script = scripts['hsk2-transit']![Number(q.audioId.split(':').at(-1)) - 1]![1];
      const clauses = script.split('。').filter(Boolean);
      const match = clauses.find((clause) => clause.includes(cue));
      expect(match, q.id + ': missing cue ' + cue).toBeTruthy();
      expect(match, q.id).toContain(ans);
      seen.add(q.skill + '/' + script);
    } else {
      const rows = q.notice!.detail.split('\n').map((row) => row.split('　'));
      expect(rows.find(([k]) => k === cue)?.[1], q.id).toBe(ans);
      seen.add(q.skill + '/' + q.prompt + '/' + q.notice!.detail);
    }
  }
  expect(seen.size).toBe(8);
});

it('matches HSK 2 travel plans and Harbor Cafe drinks across speech and boards with 8 unique stimuli each', () => {
  const specs = [
    {
      lessonId: 'hsk2-transit-2-2', prereq: 'hsk2-transit-2-1', chapter: 'hsk2-travel',
      answers: { flight: '出国飞外国', hotel: '酒店楼', tour: '旅游' },
      cues: [['inside', '里面'], ['outside', '外面'], ['beside', '旁边']],
    },
    {
      lessonId: 'hsk2-cafe-2-1', prereq: 'hsk2-transit-2-1', chapter: 'hsk2-cafe',
      answers: { coffee: '咖啡', greentea: '绿茶', milktea: '奶茶' },
      cues: [['meat', '肉'], ['fish', '鱼'], ['flower', '送花']],
    },
    {
      lessonId: 'hsk2-cafe-2-2', prereq: 'hsk2-cafe-2-1', chapter: 'hsk2-shop',
      answers: { pants: '裤子', bag: '包', watch: '手表' },
      cues: [['red', '红色'], ['white', '白色'], ['green', '绿色']],
    },
    {
      lessonId: 'hsk2-sports-2-1', prereq: 'hsk2-cafe-2-1', chapter: 'hsk2-sports',
      answers: { running: '跑步', basketball: '打篮球', soccer: '踢足球' },
      cues: [['sunny', '晴'], ['overcast', '阴'], ['sometimes', '有时']],
    },
    {
      lessonId: 'hsk2-sports-2-2', prereq: 'hsk2-sports-2-1', chapter: 'hsk2-hobby',
      answers: { dance: '跳舞', paint: '画', bird: '鸟' },
      cues: [['childhood', '小时候'], ['on your own', '自己'], ['wish list', '希望']],
    },
    {
      lessonId: 'hsk2-home-2-1', prereq: 'hsk2-sports-2-1', chapter: 'hsk2-health',
      answers: { medicine: '药', wash: '洗手间', bed: '床' },
      cues: [['headache', '头疼'], ['sore eyes', '眼睛疼'], ['sore hand', '手疼']],
    },
    {
      lessonId: 'hsk2-home-2-2', prereq: 'hsk2-home-2-1', chapter: 'hsk2-family',
      answers: { birthday: '生日', newyear: '过年', intro: '介绍' },
      cues: [['grandpa', '爷爷奶奶'], ['husband', '丈夫妻子'], ['boy', '男孩儿女孩儿']],
    },
    {
      lessonId: 'hsk2-school-2-1', prereq: 'hsk2-home-2-1', chapter: 'hsk2-school',
      answers: { notebook: '本子', vocab: '词', exam: '考试' },
      cues: [['coming in', '进来'], ['going out', '出去'], ['coming over', '过来']],
    },
    {
      lessonId: 'hsk2-school-2-2', prereq: 'hsk2-school-2-1', chapter: 'hsk2-online',
      answers: { online: '上网', remember: '记得', reason: '因为所以' },
      cues: [['coming up', '上来'], ['coming down', '下来'], ['going down', '下去']],
    },
    {
      lessonId: 'hsk3-errands-3-1', prereq: 'hsk2-mock-2-1', chapter: 'hsk3-errands',
      answers: { move: '搬家', clean: '打扫', check: '查丢' },
      cues: [['first floor', '一层'], ['second floor', '二层'], ['third floor', '三层']],
    },
    {
      lessonId: 'hsk3-errands-3-2', prereq: 'hsk3-errands-3-1', chapter: 'hsk3-profiles',
      answers: { passport: '护照', card: '卡', leave: '请假' },
      cues: [['auntie', '阿姨'], ['neighbor', '邻居'], ['senior', '老人']],
    },
    {
      lessonId: 'hsk3-office-3-1', prereq: 'hsk3-errands-3-1', chapter: 'hsk3-office',
      answers: { meeting: '开会', roster: '名单', decision: '决定' },
      cues: [['manager', '经理'], ['workday', '工作日'], ['right away', '马上']],
    },
    {
      lessonId: 'hsk3-office-3-2', prereq: 'hsk3-office-3-1', chapter: 'hsk3-career',
      answers: { email: '邮件', letter: '信', website: '网站' },
      cues: [['colleague', '同事'], ['important', '重要'], ['simple', '简单']],
    },
    {
      lessonId: 'hsk3-office-3-3', prereq: 'hsk3-office-3-2', chapter: 'hsk3-reports',
      answers: { improve: '提高水平', develop: '打算发展', vacation: '休假假期' },
      cues: [['change', '变化'], ['choice', '选择'], ['holiday', '放假']],
    },
    {
      lessonId: 'hsk3-market-3-1', prereq: 'hsk3-office-3-1', chapter: 'hsk3-dining',
      answers: { cake: '蛋糕', noodles: '方便面', drinks: '饮料矿泉水' },
      cues: [['hungry', '饿'], ['thirsty', '渴'], ['guest', '客人']],
    },
    {
      lessonId: 'hsk3-market-3-2', prereq: 'hsk3-market-3-1', chapter: 'hsk3-wardrobe',
      answers: { fruit: '西瓜香蕉', coat: '大衣衬衫', drink: '冰啤酒' },
      cues: [['bank card', '银行卡'], ['credit card', '信用卡'], ['altogether', '一共']],
    },
    {
      lessonId: 'hsk3-market-3-3', prereq: 'hsk3-market-3-2', chapter: 'hsk3-gifts',
      answers: { shoes: '一双鞋', umbrella: '雨衣伞', shorts: '短裤' },
      cues: [['blue', '蓝'], ['yellow', '黄色'], ['special', '特别']],
    },
    {
      lessonId: 'hsk3-rail-3-1', prereq: 'hsk3-market-3-1', chapter: 'hsk3-rail',
      answers: { rail: '高铁', car: '汽车司机', bike: '自行车船' },
      cues: [['ticket check', '检票'], ['luggage', '行李箱子'], ['intersection', '路口']],
    },
    {
      lessonId: 'hsk3-rail-3-2', prereq: 'hsk3-rail-3-1', chapter: 'hsk3-compass',
      answers: { hotel: '宾馆', street: '附近街', map: '地图' },
      cues: [['east', '东方'], ['west', '西方'], ['north', '北方']],
    },
    {
      lessonId: 'hsk3-clinic-3-1', prereq: 'hsk3-rail-3-1', chapter: 'hsk3-clinic',
      answers: { rest: '住院', exercise: '锻炼', care: '洗澡刷牙' },
      cues: [['fever', '发烧'], ['cold', '感冒'], ['discharge', '出院']],
    },
    {
      lessonId: 'hsk3-clinic-3-2', prereq: 'hsk3-clinic-3-1', chapter: 'hsk3-home',
      answers: { ac: '空调', fridge: '冰箱', washer: '洗衣机' },
      cues: [['bathroom', '卫生间'], ['the room', '屋子'], ['weekend', '周末']],
    },
    {
      lessonId: 'hsk3-nature-3-1', prereq: 'hsk3-clinic-3-1', chapter: 'hsk3-seasons',
      answers: { spring: '春天开花', autumn: '秋天凉快爬山', sea: '河海' },
      cues: [['sun', '太阳'], ['moon', '月亮'], ['wind', '刮风']],
    },
    {
      lessonId: 'hsk3-nature-3-2', prereq: 'hsk3-nature-3-1', chapter: 'hsk3-zoo',
      answers: { panda: '大熊猫', herd: '马牛羊', park: '公园花园' },
      cues: [['zoo', '动物园'], ['city', '城市'], ['famous', '有名']],
    },
    {
      lessonId: 'hsk3-arena-3-1', prereq: 'hsk3-nature-3-1', chapter: 'hsk3-arena',
      answers: { tennis: '网球', badminton: '羽毛球', jump: '跳游戏' },
      cues: [['stadium', '体育馆'], ['court', '球场'], ['sports meet', '运动会']],
    },
    {
      lessonId: 'hsk3-arena-3-2', prereq: 'hsk3-arena-3-1', chapter: 'hsk3-arts',
      answers: { concert: '音乐表演', photo: '相机照片', news: '文化新闻' },
      cues: [['gala', '晚会'], ['painter', '画家'], ['newspaper', '报纸']],
    },
    {
      lessonId: 'hsk3-academy-3-1', prereq: 'hsk3-arena-3-1', chapter: 'hsk3-campus',
      answers: { library: '图书馆电子书', notes: '笔记本铅笔', homework: '课本作业' },
      cues: [['principal', '校长'], ['class', '班级'], ['after school', '放学']],
    },
    {
      lessonId: 'hsk3-academy-3-2', prereq: 'hsk3-academy-3-1', chapter: 'hsk3-study',
      answers: { dict: '词典字典', review: '复习课文', math: '数学难题' },
      cues: [['foreign language', '外语'], ['dialogue', '对话'], ['clever', '聪明']],
    },
    {
      lessonId: 'hsk3-academy-3-3', prereq: 'hsk3-academy-3-2', chapter: 'hsk3-usage',
      answers: { common: '常见常用', almost: '几乎差不多', must: '一定应该' },
      cues: [['ordinary', '一般'], ['of course', '当然'], ['had better', '最好']],
    },
    {
      lessonId: 'hsk3-feelings-3-1', prereq: 'hsk3-academy-3-1', chapter: 'hsk3-feelings',
      answers: { joy: '开心喜爱', worry: '担心着急', upset: '生气难过' },
      cues: [['inward heart', '心里'], ['interest', '感兴趣'], ['what to do', '怎么办']],
    },
    {
      lessonId: 'hsk3-feelings-3-2', prereq: 'hsk3-feelings-3-1', chapter: 'hsk3-fellowship',
      answers: { chat: '一块儿聊天儿', meet: '遇见认得', holiday: '欢迎过节' },
      cues: [['uncle', '叔叔'], ['sisters', '姐妹'], ['students', '男生女生']],
    },
    {
      lessonId: 'hsk3-logic-3-1', prereq: 'hsk3-feelings-3-1', chapter: 'hsk3-time',
      answers: { festival: '新年节日', justnow: '刚才一刻', longtime: '一直好久' },
      cues: [['previous years', '以前前年'], ['recently', '最近'], ['soon after', '不久以后']],
    },
    {
      lessonId: 'hsk3-logic-3-2', prereq: 'hsk3-logic-3-1', chapter: 'hsk3-sequence',
      answers: { first: '先然后终于', middle: '中间分开', range: '以上以下' },
      cues: [['suddenly', '突然'], ['always', '总是'], ['at the end', '直到最后']],
    },
    {
      lessonId: 'hsk3-logic-3-3', prereq: 'hsk3-logic-3-2', chapter: 'hsk3-logic',
      answers: { condition: '如果只要', both: '不但而且', choice: '除了或者' },
      cues: [['for the sake of', '为了'], ['however', '可是'], ['for example', '比如']],
    },
    {
      lessonId: 'hsk3-logic-3-4', prereq: 'hsk3-logic-3-3', chapter: 'hsk3-discourse',
      answers: { seem: '好像以为', heard: '听说其实', turn: '变成受到' },
      cues: [['it appears', '看来'], ['in what way', '怎样'], ['a great many', '好多']],
    },
  ] as const;
  for (const spec of specs) {
    const lesson = getLessonDefinition(spec.lessonId, 1);
    expect(lesson?.prerequisiteLessonIds).toEqual([spec.prereq]);
    const steps = [...lesson!.learningSteps, ...lesson!.corrections.flatMap((c) => c.steps)];
    const seen = new Set<string>();
    for (const q of [...steps.flatMap((s) => s.practice ? [s.practice] : []), ...lesson!.quiz, ...lesson!.reviews,
      ...lesson!.corrections.map((c) => c.question)]) {
      if ('number' in q) throw new Error('Expected contextual question for ' + spec.lessonId);
      const ans = (spec.answers as Record<string, string>)[q.correctChoiceId!]!;
      expect(ans, q.id).toBeTruthy();
      const cue = spec.cues.find(([needle]) => q.prompt.toLowerCase().includes(needle))![1];
      if (q.audioId) {
        const script = scripts[spec.chapter]![Number(q.audioId.split(':').at(-1)) - 1]![1];
        const clauses = script.split('。').filter(Boolean);
        const match = clauses.find((clause) => clause.includes(cue));
        expect(match, q.id + ': missing cue ' + cue).toBeTruthy();
        expect(match, q.id).toContain(ans);
        seen.add(q.skill + '/' + script);
      } else {
        const rows = q.notice!.detail.split('\n').map((row) => row.split('　'));
        expect(rows.find(([k]) => k === cue)?.[1], q.id).toBe(ans);
        seen.add(q.skill + '/' + q.prompt + '/' + q.notice!.detail);
      }
    }
    expect(seen.size, spec.lessonId).toBe(8);
  }
});

it('grades unseen four-choice HSK 2 integrated mock scenarios across all Harbor domains', () => {
  const mock = getLessonDefinition('hsk2-mock-2-1', 1);
  expect(mock?.prerequisiteLessonIds).toEqual(['hsk2-school-2-1']);
  const answers: Record<string, string> = {
    travel: '地铁机场出国旅游',
    cafe: '饭馆咖啡商场手表',
    sports: '打篮球跳舞',
    school: '高中考试上网',
  };
  const cues = [['new year', '过年'], ['grandpa', '爷爷'], ['sunny', '晴'], ['pharmacy', '药店']] as const;
  const steps = [...mock!.learningSteps, ...mock!.corrections.flatMap((c) => c.steps)];
  const seen = new Set<string>();
  for (const q of [...steps.flatMap((s) => s.practice ? [s.practice] : []), ...mock!.quiz, ...mock!.reviews,
    ...mock!.corrections.map((c) => c.question)]) {
    if ('number' in q) throw new Error('Expected contextual question for hsk2-mock-2-1');
    expect(q.choices).toHaveLength(4);
    const ans = answers[q.correctChoiceId!]!;
    expect(ans, q.id).toBeTruthy();
    const cue = cues.find(([needle]) => q.prompt.toLowerCase().includes(needle))![1];
    if (q.audioId) {
      const script = scripts['hsk2-mock']![Number(q.audioId.split(':').at(-1)) - 1]![1];
      const clauses = script.split('。').filter(Boolean);
      expect(clauses).toHaveLength(4);
      const match = clauses.find((clause) => clause.includes(cue));
      expect(match, q.id + ': missing cue ' + cue).toBeTruthy();
      expect(match, q.id).toContain(ans);
      seen.add(q.skill + '/' + script);
    } else {
      const rows = q.notice!.detail.split('\n').map((row) => row.split('　'));
      expect(rows).toHaveLength(4);
      expect(rows.find(([k]) => k === cue)?.[1], q.id).toBe(ans);
      seen.add(q.skill + '/' + q.prompt + '/' + q.notice!.detail);
    }
  }
  expect(seen.size).toBe(8);
});

it('grades unseen four-choice HSK 3 integrated mock scenarios across Jade Citadel and Emerald Peaks', () => {
  const mock = getLessonDefinition('hsk3-mock-3-1', 1);
  expect(mock?.prerequisiteLessonIds).toEqual(['hsk3-logic-3-1']);
  const answers: Record<string, string> = {
    citadel: '办公室会议高铁地图',
    nature: '春天大熊猫健康菜单',
    arena: '比赛音乐热情节日',
    academy: '图书馆词典开心终于',
  };
  const cues = [['recent', '最近'], ['welcome', '欢迎'], ['conditional', '如果'], ['moreover', '而且']] as const;
  const steps = [...mock!.learningSteps, ...mock!.corrections.flatMap((c) => c.steps)];
  const seen = new Set<string>();
  for (const q of [...steps.flatMap((s) => s.practice ? [s.practice] : []), ...mock!.quiz, ...mock!.reviews,
    ...mock!.corrections.map((c) => c.question)]) {
    if ('number' in q) throw new Error('Expected contextual question for hsk3-mock-3-1');
    expect(q.choices).toHaveLength(4);
    const ans = answers[q.correctChoiceId!]!;
    expect(ans, q.id).toBeTruthy();
    const cue = cues.find(([needle]) => q.prompt.toLowerCase().includes(needle))![1];
    if (q.audioId) {
      const script = scripts['hsk3-mock']![Number(q.audioId.split(':').at(-1)) - 1]![1];
      const clauses = script.split('。').filter(Boolean);
      expect(clauses).toHaveLength(4);
      const match = clauses.find((clause) => clause.includes(cue));
      expect(match, q.id + ': missing cue ' + cue).toBeTruthy();
      expect(match, q.id).toContain(ans);
      seen.add(q.skill + '/' + script);
    } else {
      const rows = q.notice!.detail.split('\n').map((row) => row.split('　'));
      expect(rows).toHaveLength(4);
      expect(rows.find(([k]) => k === cue)?.[1], q.id).toBe(ans);
      seen.add(q.skill + '/' + q.prompt + '/' + q.notice!.detail);
    }
  }
  expect(seen.size).toBe(8);
});

it('keeps each issued question and saved version resolvable', () => {
  for (const id of ['introductions-1-1', 'notice-board-1-1']) {
    for (const version of [1, 2]) {
      const definition = getLessonDefinition(id, version)!;
      for (const question of [...definition.quiz, ...definition.reviews, ...definition.corrections.map((item) => item.question)]) {
        expect(getLessonQuestion(question.id)).toEqual(question);
      }
    }
  }
});
