// Praying, the good news and help for grown-ups. Text comes in pairs: [English, 中文].
(() => {
  'use strict';
  // How to pray, in five steps: [color, title, what it means, an example]
  window.PRAY_STEPS = [
    ['blue', ['Hello, God', '神啊，祢好'], ['Start by talking to Him. Tell God how great He is.', '先開口和祂說話，告訴神祂有多麼偉大。'], ['Dear God, You made the whole world. You are strong and kind.', '親愛的神，祢創造了全世界。祢大有能力，又滿有慈愛。']],
    ['gold', ['Thank You', '謝謝祢'], ['Think of something good from today, big or small.', '想一件今天的好事，大事小事都可以。'], ['Thank You for my family, and for pancakes.', '謝謝祢給我家人，還有好吃的鬆餅。']],
    ['pink', ['I’m sorry', '對不起'], ['Tell God about something you did wrong. He loves to forgive.', '把做錯的事告訴神。祂很願意原諒你。'], ['I’m sorry I shouted at my brother.', '對不起，我對弟弟大吼大叫。']],
    ['sage', ['Please', '求祢'], ['Ask for help, for yourself and for other people.', '為自己、也為別人，求神幫助。'], ['Please help Grandma feel better.', '求祢讓奶奶快點好起來。']],
    ['blue', ['Amen', '阿們'], ['Amen means “let it be so.” We often pray in Jesus’ name, because He brings us close to God.', '「阿們」的意思是「願這事成就」。我們常常奉耶穌的名禱告，因為祂帶我們親近神。'], ['In Jesus’ name, amen.', '奉耶穌的名禱告，阿們。']]
  ];

  // Short prayers for different moments: [id, icon, title, prayer]
  window.MOMENTS = [
    ['bedtime', 'moon', ['At bedtime', '睡覺前'], ['Dear God, thank You for today. Please watch over me and my family while we sleep. Help me rest, because You are always awake. In Jesus’ name, amen.', '親愛的神，謝謝祢給我今天。我們睡覺的時候，求祢看顧我和我的家人。祢一直醒著，所以我可以安心休息。奉耶穌的名禱告，阿們。']],
    ['morning', 'sun', ['In the morning', '早上起床'], ['Good morning, God! Thank You for a new day. Help me be kind, tell the truth and remember You are with me. In Jesus’ name, amen.', '神啊，早安！謝謝祢給我新的一天。求祢幫助我善良、說實話，也記得祢與我同在。奉耶穌的名禱告，阿們。']],
    ['meal', 'bowl', ['Before we eat', '吃飯前'], ['Dear God, thank You for this food and for the hands that made it. Please feed everyone who is hungry today. In Jesus’ name, amen.', '親愛的神，謝謝祢賜給我們食物，也謝謝做飯的人。求祢讓今天肚子餓的人都有東西吃。奉耶穌的名禱告，阿們。']],
    ['scared', 'cloud', ['When I feel scared', '害怕的時候'], ['Dear Jesus, I feel scared. You are stronger than anything. Please stay close to me and help my heart feel calm. In Your name, amen.', '親愛的耶穌，我好害怕。祢比什麼都更強。求祢靠近我，讓我的心平靜下來。奉祢的名禱告，阿們。']],
    ['sad', 'drop', ['When I feel sad', '難過的時候'], ['Dear God, I feel sad today. You see my tears. Please hold me close, and show me someone I can talk to. In Jesus’ name, amen.', '親愛的神，今天我很難過。祢看見我的眼淚。求祢抱緊我，也讓我找到可以說話的人。奉耶穌的名禱告，阿們。']],
    ['angry', 'flame', ['When I feel angry', '生氣的時候'], ['Dear God, I am so angry. Please help me slow down and not hurt anyone. Show me what to do next. In Jesus’ name, amen.', '親愛的神，我好生氣。求祢幫助我慢下來，不要傷害別人，讓我知道接下來該怎麼做。奉耶穌的名禱告，阿們。']],
    ['sorry', 'heart', ['When I did something wrong', '做錯事的時候'], ['Dear God, I did something wrong, and I am sorry. Thank You that Jesus died so I can be forgiven. Help me make it right. In Jesus’ name, amen.', '親愛的神，我做錯了事，對不起。謝謝耶穌為我死，讓我可以得到赦免。求祢幫助我去補救。奉耶穌的名禱告，阿們。']],
    ['school', 'book', ['For school', '上學的時候'], ['Dear God, please help me learn, listen and try hard. Help me be a good friend, especially to someone who is alone. In Jesus’ name, amen.', '親愛的神，求祢幫助我學習、專心聽、努力做。幫助我作一個好朋友，特別是對孤單的同學。奉耶穌的名禱告，阿們。']],
    ['sick', 'plus', ['For someone who is sick', '為生病的人'], ['Dear God, someone I love is sick. Please be close to them, help them and give the doctors wisdom. In Jesus’ name, amen.', '親愛的神，我愛的人生病了。求祢親近他、幫助他，也給醫生智慧。奉耶穌的名禱告，阿們。']],
    ['family', 'home', ['For my family', '為我的家人'], ['Dear God, thank You for my family. Help us love each other, say sorry quickly and forgive. In Jesus’ name, amen.', '親愛的神，謝謝祢給我家人。幫助我們彼此相愛，願意說對不起，也願意原諒。奉耶穌的名禱告，阿們。']]
  ];

  // Quick ideas for what to pray about.
  window.SPARKS = [
    ['Name three good things from today. Thank God for each one.', '說出今天的三件好事，一件一件感謝神。'],
    ['Who seemed sad today? Ask God to be close to them.', '今天誰看起來很難過？求神親近他。'],
    ['Look out of the window. Thank God for something you see.', '看看窗外，為你看見的一樣東西感謝神。'],
    ['Tell God about one thing that worries you.', '把一件讓你擔心的事告訴神。'],
    ['Pray for someone who is hard to love.', '為一個很難相處的人禱告。'],
    ['Say sorry to God for one thing. Then thank Him for forgiving you.', '為一件事向神說對不起，然後謝謝祂原諒你。'],
    ['Thank God for your favorite food and the people who made it.', '為你最喜歡的食物，也為做它的人感謝神。'],
    ['Ask God to help you be brave about something tomorrow.', '求神幫助你勇敢面對明天的一件事。'],
    ['Pray for your teacher by name.', '說出老師的名字，為他禱告。'],
    ['Be quiet for ten slow breaths. God is right here.', '安靜下來，慢慢呼吸十次。神就在這裡。'],
    ['Tell God one thing you love about Him.', '告訴神，你最愛祂的哪一點。'],
    ['Pray for children in another country.', '為另一個國家的小朋友禱告。'],
    ['Sing your prayer tonight!', '今晚，用唱的來禱告！'],
    ['Ask someone in your family, “How can I pray for you?”', '問問家人：「我可以怎樣為你禱告？」']
  ];

  // The Lord’s Prayer, verse by verse, with a simple meaning.
  window.LORDS = [
    ['40.6.9', ['God is our loving Father. We want everyone to know how special His name is.', '神是愛我們的天父。我們希望每個人都知道祂的名是何等寶貴。']],
    ['40.6.10', ['We ask God to be King here, so that people love and obey Him like they do in heaven.', '我們求神在這裡作王，讓人愛祂、順服祂，就像在天上一樣。']],
    ['40.6.11', ['We ask God for what we need today.', '我們求神賜給我們今天所需要的。']],
    ['40.6.12', ['Our “debts” are the wrong things we have done. We ask God to forgive us, and we forgive other people too.', '「債」就是我們所做的錯事。我們求神赦免，也去原諒別人。']],
    ['40.6.13', ['We ask God to help us choose what is right and to keep us safe from evil.', '我們求神幫助我們做對的選擇，保護我們遠離惡事。']]
  ];

  // The gospel in six pictures: [story id, page, title, text, verse]
  window.GOOD_NEWS = [
    ['creation', 4, ['God made you, and He loves you', '神造了你，也愛你'], ['God made everything, and He made you on purpose. He knows you, and He wants you to know Him.', '神造了萬物，也特意造了你。祂認識你，也希望你認識祂。'], '1.1.27'],
    ['garden', 2, ['We all do wrong things', '我們都會做錯事'], ['We lie, we are unkind, and we want our own way instead of God’s. The Bible calls this sin. It pulls us away from God, and we can’t fix it ourselves.', '我們會說謊、對人不好，只想照自己的意思，不照神的意思。聖經把這叫作罪。罪使我們和神分開，我們自己沒辦法解決。'], '45.3.23'],
    ['birth', 2, ['So God sent Jesus', '所以神差耶穌來'], ['Jesus is God’s own Son. He became a person like us. He never did anything wrong, not once.', '耶穌是神的兒子。祂成為和我們一樣的人，卻從來沒有做錯過一件事。'], '43.3.16'],
    ['cross', 3, ['Jesus died for us', '耶穌為我們死'], ['On the cross, Jesus took the punishment for our sin. He did it because He loves us.', '在十字架上，耶穌替我們的罪受了懲罰。祂這樣做，是因為祂愛我們。'], '45.5.8'],
    ['risen', 3, ['Jesus is alive again!', '耶穌又活過來了！'], ['On the third day, Jesus rose from the dead. Sin and death did not win. Jesus won!', '第三天，耶穌從死裡復活。罪和死亡沒有得勝，是耶穌得勝了！'], '46.15.3-4'],
    ['children', 4, ['It is a gift, and you can say yes', '這是禮物，你可以接受'], ['We can’t earn God’s love by being good. It is a gift. We turn away from sin and trust Jesus. Then God forgives us, makes us His children and stays with us forever.', '我們不能靠表現好來換取神的愛，這是一份禮物。我們離開罪、信靠耶穌，神就赦免我們，讓我們作祂的兒女，永遠與我們同在。'], '49.2.8']
  ];
  window.YES_PRAYER = ['Dear God, I know I do wrong things, and I am sorry. Thank You for sending Jesus to die for me and rise again. Please forgive me. I trust You, Jesus. I want to follow You. Amen.', '親愛的神，我知道我會做錯事，對不起。謝謝祢差耶穌來為我死，又復活。求祢赦免我。耶穌，我信靠祢，我要跟隨祢。阿們。'];

  // Make a prayer: tap to choose. Each choice reads well after its opening words.
  window.MAKER = [
    ['thanks', ['Thank You for…', '謝謝祢給我……'], [['my family', '家人'], ['my friends', '朋友'], ['food to eat', '食物'], ['a place to sleep', '睡覺的地方'], ['animals', '動物'], ['sunshine and rain', '陽光和雨水'], ['music', '音樂'], ['Jesus', '耶穌']]],
    ['sorry', ['I’m sorry for…', '對不起，我……'], [['being unkind', '對人不好'], ['not telling the truth', '沒有說實話'], ['not listening', '不聽話'], ['not sharing', '不肯分享'], ['losing my temper', '亂發脾氣'], ['forgetting You', '忘記了祢']]],
    ['please', ['Please help me…', '求祢幫助我……'], [['be brave', '勇敢'], ['sleep well', '睡得好'], ['be a good friend', '作一個好朋友'], ['forgive someone', '原諒別人'], ['learn new things', '學會新的東西'], ['be patient', '有耐心'], ['know You better', '更認識祢']]],
    ['others', ['Please be with…', '求祢與他們同在：'], [['my mom and dad', '爸爸媽媽'], ['my brothers and sisters', '兄弟姊妹'], ['my grandparents', '爺爺奶奶、外公外婆'], ['people who are sick', '生病的人'], ['people who are lonely', '孤單的人'], ['my teacher', '老師']]]
  ];

  window.PARENTS = [
    [['A simple bedtime routine', '簡單的睡前時光'], ['Dim the lights and let your child pick a story. Read it, then ask one question. Say the verse together. Pray, letting your child go first if they want to. Ten minutes is plenty.', '把燈光調暗，讓孩子選一個故事。讀完以後，問一個問題，一起唸經文，然後禱告。孩子願意的話，讓他先禱告。十分鐘就很足夠了。']],
    [['Which reading level?', '該選哪一種程度？'], ['Little ones has one or two short sentences a page, for about ages 3 to 7. Bigger kids tells more of the story, for about ages 8 and up. Teens can read the real passage at the end of every story.', '「小小孩」每頁一兩句，大約適合三到七歲。「大孩子」的故事比較詳細，大約適合八歲以上。青少年可以在故事最後讀完整的聖經經文。']],
    [['How true to the Bible is this?', '這些故事忠於聖經嗎？'], ['The stories are retold in simple words, and the pictures are imagined. The memory verses are always the full Bible text, and each story links to the passage it comes from. Read that together as your child grows.', '故事是用簡單的話重新講述，圖畫是想像出來的。背誦的經文都是完整的聖經原文，每個故事也附上經文出處。孩子漸漸長大，可以一起讀原文。']],
    [['My child asks about sin or death', '孩子問到罪和死亡'], ['Answer simply and honestly, and it’s fine to say you don’t know. Come back to what is sure: God loves us, Jesus died and rose, and nothing can separate us from Him. If a story upsets your child, stop and hold them. It can wait.', '簡單、誠實地回答，不知道也可以說不知道。回到確定的事：神愛我們，耶穌死了又復活，沒有什麼能使我們與祂隔絕。如果故事讓孩子不安，就停下來抱抱他，改天再讀。']],
    [['My child wants to follow Jesus', '孩子想要跟隨耶穌'], ['Celebrate! There is no need to rush or push. Ask what they understand, read The Good News again together, and talk with your pastor or a children’s leader at church.', '好好為他高興！不用催促，也不用施壓。問問他明白了什麼，一起再讀一次「好消息」，也和教會的牧師或兒童主日學老師談談。']]
  ];

  window.BLESSING = '4.6.24-26';
  window.LESSON_VERSES = [...new Set([...window.LORDS.map(x => x[0]), ...window.GOOD_NEWS.map(x => x[4]), window.BLESSING, '45.10.9'])];
})();
