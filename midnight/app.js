(function () {
  "use strict";

  var $ = function (id) { return document.getElementById(id); };
  var DECK = window.DECKS.cet6.words;
  var STORE_KEY = "midnightfm.v2";       // 新版；v1 保留在本地，作为回退
  var LEGACY_KEY = "midnightfm.v1";
  var SHOW_TYPES = ["call", "news", "letter", "proof"];
  var META = {
    call:   { ico: "☎️", name: "连线对谈", tag: "LIVE CALL",
              desc: "听众一句话，你一句回应 · 只播声音，不给字幕",
              dir: "3 号线接进来，先把声音放出来——他说完了你再挑回应。" },
    news:   { ico: "📡", name: "滚动快讯", tag: "NEWS FILL",
              desc: "听一段新闻原声，把稿子里挖掉的词填回去",
              dir: "切新闻中心，四条快讯，我挖了四个词，注意数字和转折。" },
    letter: { ico: "✉️", name: "深夜来信", tag: "PASSAGE Q&A",
              desc: "听一封信，回答理解题 · 细节 / 推断 / 态度",
              dir: "这封信念完再出题，先别急着看选项。" },
    proof:  { ico: "🎚", name: "声轨校对", tag: "A/B PROOF",
              desc: "同一件事两盘带，听出差在时间、地点还是事实上",
              dir: "A 面 B 面都放一遍，把两盘的出入标出来——只标真的。" }
  };

  /* =============================================================
     节目内容库
     ============================================================= */
  /* ---- 连线对谈：对方一句，你选一句回 ---- */
  var CALLS = [{"who":"Anna","topic":"给妈妈点一首歌","turns":[{"line":"Hi, I'd like to dedicate a song to my mom. It's her birthday today.","opts":["Happy birthday to her! What song would she like to hear?","Sorry, we don't take dedications anymore.","What's your mother's name and your credit card number?","I prefer jazz, to be honest."],"ok":0,"react":"Thank you! 'Here Comes the Sun' — she loves the Beatles."},{"line":"She worked as a nurse for thirty years, often on night shifts.","opts":["Thirty years? That's a lot of money.","Then this song is long overdue. Tell us a bit about her.","Why didn't she become a doctor instead?","Nurses have nothing to do with music."],"ok":1,"react":"She never complained, even after the hardest nights. I really admire her."},{"line":"Could you play it right now? She's listening in the car.","opts":["Of course. Mom, if you're out there — this one's for you.","The queue is full, try again tomorrow.","I only play songs between midnight and one.","Cars shouldn't have radios."],"ok":0,"react":"(laughs) She's smiling already. Thank you, really."},{"line":"One last thing — how do I get the recording of tonight's show?","opts":["Recordings are strictly forbidden, don't ask again.","You'll have to memorize the whole show.","It'll be on our website within the hour, as always.","What recording?"],"ok":2,"react":"Perfect. Good night to you, and thank you again."}]},{"who":"Leo","topic":"楼下的卡拉OK","turns":[{"line":"Am I on air? OK. I just moved above a karaoke bar. The noise starts at eleven and ends at two.","opts":["Karaoke? You should just join them, honestly.","Two a.m. is early where I come from.","That sounds brutal. Have you talked to the owner yet?","Why did you even move to that apartment?"],"ok":2,"react":"I knocked once, but the music was too loud for anyone to hear me. Should I call the city?"},{"line":"There's a noise complaint line, but I hate making enemies in the building.","opts":["Enemies are overrated anyway.","Sell the apartment immediately.","Maybe you could sing louder than them.","You're not reporting a person, you're reporting a decibel. Try it."],"ok":3,"react":"A decibel report. That's… actually reasonable. And if it doesn't work?"},{"line":"Honestly, I'm considering soundproofing my bedroom wall. Is that crazy?","opts":["Not at all. Foam panels are cheap, and you'll sleep like a rock.","Very crazy. Move out tonight.","Sleep is a luxury for the rich.","Walls can't hear anything, so why bother?"],"ok":0,"react":"Foam panels. I'll look into it tomorrow. Thanks — I feel less alone now."},{"line":"Play something calm before I go? Something that sounds like silence.","opts":["Silence isn't a song. Goodbye.","Coming up — the quietest song we own. Sleep well, neighbor.","We only play heavy metal at this hour.","Buy earplugs and hang up."],"ok":1,"react":"(laughs) Good night, Midnight FM."}]},{"who":"Kevin","topic":"第三次考六级","turns":[{"line":"It's my third attempt at the CET-6 listening section. I freeze the moment the recording starts.","opts":["Third attempt? Maybe English just isn't for you.","The recording can't hear you, so why freeze?","Have you tried turning up the volume?","Freezing usually means you're chasing every single word. Try hunting for the idea instead."],"ok":3,"react":"Hunting for the idea… I do catch myself panicking over single words."},{"line":"And my mind wanders the second I lose one sentence.","opts":["Let that sentence go — the next one won't wait for you.","Then train your mind to never wander. Simple.","Ask the speaker to repeat, obviously.","Losing one sentence is the end of the world."],"ok":0,"react":"Right. In a real exam nobody rewinds. So the skill is… recovering fast?"},{"line":"How do I practice recovering? Any drill?","opts":["Listen to the same tape a thousand times.","Recovering is a talent, not a drill.","Listen to a passage, and every time you drift, note where — not what — you lost it.","Read the transcript first, then memorize it."],"ok":2,"react":"Note where, not what. That's clever. I'll try it tonight."},{"line":"If I pass this time, can I call back and share the news?","opts":["Our lines are too busy for victories.","That's exactly what this line is for. We'll play your song too.","Only if you score above 600.","Don't count your chickens."],"ok":1,"react":"Deal. Wish me luck — and good night to everyone out there cramming."}]},{"who":"Mira","topic":"地铁上捡到的钱包","turns":[{"line":"Weird night. I found a wallet on the last metro — cash inside, no name, just a photo of a golden retriever.","opts":["Finders keepers, that's the rule.","Someone out there is missing both the cash and the dog's photo. How do we find them?","What breed of retriever, exactly?","Why were you on the metro so late?"],"ok":1,"react":"Exactly. The metro office has it now, but nobody has claimed it for two days."},{"line":"Here's my idea: describe the photo on air, and see if the owner calls in.","opts":["Descriptions on air are against policy.","Nobody listens to the radio anymore.","Better keep the photo as a souvenir.","Do it. Midnight radio is basically a searchlight for lost things."],"ok":3,"react":"Okay — golden retriever, red bandana, sitting on a beach. If that's your dog, call the station."},{"line":"…Wait. Someone's calling the studio line right now! Should I pick up?","opts":["Pick up! This might be the fastest rescue in radio history.","Let it ring — suspense is good for ratings.","Unknown numbers are always scammers.","First, verify the dog's identity."],"ok":0,"react":"Picking up… (pause) It's her! The owner! She's been calling the metro office since Monday!"},{"line":"She wants to thank the station. What do I tell her?","opts":["Tell her we charge a small handling fee.","Tell her nothing, hang up politely.","Tell her the real hero is whoever checks lost property twice.","Tell her the dog did all the work."],"ok":2,"react":"(laughs) Noted. Tonight feels like a movie, seriously."}]},{"who":"Theo","topic":"从冰岛回来的人","turns":[{"line":"I just got back from Iceland. Ten days, one backpack, and a rental car with a very nervous driver — me.","opts":["Iceland? That's basically empty and cold.","Backpacks are overrated.","I prefer staycations myself.","What does a nervous driver do about Icelandic one-lane bridges?"],"ok":3,"react":"You hold your breath and hope the insurance covers courage. But beyond the driving — the silence there is unreal."},{"line":"No traffic, no notifications. My phone had no signal for three whole days.","opts":["No signal? I couldn't survive one hour.","Three days of real silence. What did it do to your head?","You should have bought a better phone plan.","Silence is just the absence of sound."],"ok":1,"react":"It reset something. By day two I stopped reaching for it. On day three I just watched the light change."},{"line":"There was one moment — a black beach, nobody around — and I actually talked out loud to myself.","opts":["Talking to yourself is a warning sign.","Black beaches are just dirty beaches.","That's the true test of a trip: whether you enjoy your own company.","You should have brought a friend, then."],"ok":2,"react":"Ha! Maybe. But out there it felt less like a warning and more like a conversation."},{"line":"So — dedicate a song to everyone stuck at a desk, dreaming of a black beach?","opts":["With pleasure. May the signal carry you back to that silence.","Stuck people don't deserve songs.","Beaches are fully booked this season.","Just show them your photos instead."],"ok":0,"react":"Perfect. This one's for the daydreamers."}]}];;

  /* ---- 滚动快讯：整段听 → 词库填空（@@ 为空位） ---- */
  var NEWS = [{"head":"City to Ban Single-Use Plastics at Public Events","text":"The city council has voted to @@ single-use plastics at all public events starting next spring. Officials say the ban will @@ nearly forty percent of the waste produced at festivals and markets. Small vendors will receive a @@ to help cover the cost of paper and bamboo alternatives. Environmental groups welcomed the decision, but warned that enforcement, not ambition, will @@ whether the policy succeeds.","answers":["abolish","eliminate","subsidy","determine"],"extra":["preserve","collapse"]},{"head":"New Solar Farm Begins Generating Power","text":"A new solar farm on the edge of the city began @@ electricity this week. With a @@ of fifty megawatts, it is expected to power more than twelve thousand homes. The project was delayed twice by planning disputes, and its final cost @@ early estimates by nearly a fifth. Engineers argue that despite the @@, the farm will pay for itself within a decade.","answers":["generating","capacity","exceeded","setback"],"extra":["revenue","decline"]},{"head":"Sleep Found to Consolidate Memory, Study Says","text":"Researchers tracking four hundred @@ have found that people who slept fewer than six hours @@ about forty percent less of what they studied the previous day. The team says memory @@ happens mostly during deep sleep, when the brain replays the day's experiences. The lead author notes the findings do not @@ cramming, but they do suggest that a full night's sleep is part of studying itself.","answers":["participants","retained","consolidation","justify"],"extra":["prohibit","capacity"]},{"head":"Empty Offices Are Becoming Apartments","text":"Since the pandemic, almost a third of office @@ in the downtown district stand empty. Landlords are @@ empty floors into apartments, gyms and small studios, a @@ that planners say could reshape the entire district within ten years. Not everyone welcomes the change: some argue the city will @@ the daytime crowds that kept restaurants and shops alive.","answers":["premises","converting","transformation","miss"],"extra":["sacrifice","retain"]},{"head":"Medieval Medical Text Discovered in Monastery","text":"A manuscript discovered in a monastery basement may be the oldest known copy of a medieval medical text. Scholars initially @@ that the document was a nineteenth-century forgery, but carbon dating proved otherwise. Experts spent three years trying to @@ its faded script, working under the @@ that the ink would not survive further handling. The text @@ treatments for common illnesses and, surprisingly, a chapter on the care of bees.","answers":["suspected","decipher","assumption","prescribes"],"extra":["describe","interruption"]},{"head":"Airlines to Launch Flights on Sustainable Fuel","text":"Two major airlines will @@ flights powered entirely by sustainable fuel on selected European routes next month. The fuel, made from used cooking oil and agricultural waste, cuts carbon @@ by roughly seventy percent. Its price remains a serious @@: sustainable fuel currently costs nearly three times as much as kerosene. Industry analysts @@ that wider adoption will require both subsidies and passenger patience.","answers":["launch","emissions","obstacle","estimate"],"extra":["imitation","expenditure"]},{"head":"University Makes AI Ethics Course Compulsory","text":"The university will @@ a compulsory course on artificial intelligence ethics for all engineering students from next autumn. The decision follows growing @@ over student projects that collected public data without consent. Faculty members will @@ the curriculum together with lawyers and philosophers, and the first cohort will be @@ on case studies rather than traditional exams.","answers":["introduce","controversy","design","assessed"],"extra":["compromise","abolished"]},{"head":"International Fund Pledges $200M for Rainforest","text":"An international fund has @@ two hundred million dollars to protect the rainforest region that lost the most trees last year. The money will pay local communities to @@ the forest rather than clear it, a model that has already shown @@ results in two neighboring countries. Skeptics caution that without @@ monitoring, illegal logging simply moves somewhere else.","answers":["allocated","preserve","promising","rigorous"],"extra":["deteriorate","generous"]},{"head":"Night Library Pilot Extends Opening Hours","text":"The city library will @@ a night-opening pilot at three branches next month, keeping reading rooms open until two in the morning. Officials say the move answers a growing demand from students and shift workers who have nowhere quiet to study after midnight. The pilot will cost an @@ 120,000 dollars, mostly for staff and security. Librarians welcomed the plan, but warned that @@, not ambition, will decide whether the service becomes @@.","answers":["launch","estimated","safety","permanent"],"extra":["postpone","generous"]}];;

  /* ---- 深夜来信：整封听 → 三道理解题 ---- */
  var LETTERS = [{"title":"来自夜班护士的信","text":"Dear Midnight FM. I'm a nurse, and I work the night shift at the city hospital. While the city sleeps, we measure time in beeps and alarms, and three a.m. feels like the loneliest hour ever invented. Last week, an elderly patient grabbed my hand before surgery and said, you people are the moon — nobody notices you, but the tide wouldn't move without you. I laughed, and then I nearly cried. I have kept that sentence in my pocket ever since. Most nights we don't save dramatic lives; we just keep people steady until morning. But steady matters. Please play something warm tonight, for everyone still awake in scrubs and uniforms.","qs":[{"q":"Why does the nurse quote the patient's words about the moon?","opts":["Because it gave her lasting comfort and pride in her work.","Because the patient later wrote a poem about her.","Because she wants listeners to donate to the hospital.","Because she believes nurses should work at night like the moon."],"ok":0},{"q":"How does she describe most nights at work?","opts":["Full of dramatic rescues and emergencies.","Quietly important — keeping people steady until morning.","Boring and repetitive, with little to do.","Too busy for any real contact with patients."],"ok":1},{"q":"What is the overall tone of the letter?","opts":["Angry about being unnoticed.","Doubtful about her career choice.","Warm and quietly proud.","Humorous from start to finish."],"ok":2},{"q":"What does 'we measure time in beeps and alarms' suggest?","opts":["Her shift is timed by patients' monitors rather than by the clock.","All the clocks in the hospital are broken.","She works in a very noisy building.","She sets alarms to remind herself to rest."],"ok":0}]},{"title":"辞职开书店的人","text":"I quit my accounting job last month to open a tiny bookshop. Everyone said I was throwing away eight years of training, and for the first two weeks I agreed with them — I kept calculating how many novels I would have to sell to equal one month of salary. But then an old man came in, asked for a poetry collection his late wife used to read aloud, and stayed for an hour telling me about her. Nobody ever talked to me like that across a spreadsheet. I'm not earning much, and the future is genuinely uncertain, but I stopped dreading Mondays. Am I being foolish? Maybe. But the foolishness is finally mine.","qs":[{"q":"Why did the writer quit his job?","opts":["Because his salary was cut by a third.","To do something that feels more meaningful to him.","Because the accounting firm was closing down.","To spend more time with his late wife."],"ok":1},{"q":"What happened during the difficult first two weeks?","opts":["An old customer's visit reminded him why the shop matters.","He sold enough novels to match his old salary.","His former colleagues invited him back.","He decided to close the shop and return to accounting."],"ok":0},{"q":"What does 'the foolishness is finally mine' suggest?","opts":["He regrets leaving a stable career.","He thinks others forced him into this choice.","He accepts full ownership of his risky choice.","He believes bookshops are a foolish business."],"ok":2},{"q":"How does the writer sound as he closes the letter?","opts":["Regretful and eager to return to accounting.","Self-aware and quietly determined.","Bitter towards everyone who doubted him.","Cheerful and completely free of doubt."],"ok":1}]},{"title":"留学生的小型峰会","text":"Tonight I cooked dinner for six classmates from four countries, and the kitchen looked like a small diplomatic summit. We argued — politely — about whether rice should be rinsed, whether cheese belongs on noodles, and how late is too late for coffee. My English used to be limited to textbooks; tonight I learned that 'debatable' can end an argument with a laugh. What strikes me most is how much we share once we stop performing. Everyone, it turns out, is slightly homesick, slightly broke, and slightly scared of the future. I came here to study engineering, but the real course seems to be learning how to be at ease with people who are nothing like you.","qs":[{"q":"What does 'a small diplomatic summit' describe?","opts":["A formal conference at her university.","The international dinner she hosted.","A group project negotiation.","A video call with her professors."],"ok":1},{"q":"What does she mean by 'the real course'?","opts":["Learning to feel comfortable with very different people.","Improving her spoken English through debates.","Mastering cooking across cultures.","Engineering courses are harder than expected."],"ok":0},{"q":"What do the words 'slightly homesick, slightly broke, and slightly scared' suggest?","opts":["International students are generally unhappy.","The writer regrets studying abroad.","Shared weaknesses helped the group connect honestly.","Her classmates complain too much."],"ok":2},{"q":"What do the arguments at dinner mostly concern?","opts":["Serious political differences between countries.","Small everyday habits and food customs.","Who should pay for the meal.","Their engineering coursework."],"ok":1}]},{"title":"四十三岁学小提琴","text":"I started learning the violin at forty-three, six months ago, in a class where everyone else is under twelve. My teacher, a patient nineteen-year-old, tells me my progress is 'muscular' — I think that's a compliment. The scratching in the first months was hard on my family, and our cat has moved to the third floor. But last Tuesday I played a simple melody all the way through, without stopping, and something in my chest unlocked. It struck me that we treat learning as something with a deadline, as if after thirty the door closes. It doesn't. The door is heavy, but it opens. Play something for everyone who thinks they're too old.","qs":[{"q":"What do we learn about his violin class?","opts":["It is an advanced class for adults.","He is far older than his classmates.","It meets on the third floor of his building.","His nineteen-year-old teacher founded it."],"ok":1},{"q":"What does 'muscular progress' most likely mean here?","opts":["Progress that is slow but hard-won and physical.","Progress that impresses professional musicians.","Progress achieved through bodybuilding.","Progress that comes naturally without practice."],"ok":0},{"q":"What is the message of 'the door is heavy, but it opens'?","opts":["Learning late in life is hard but possible.","Old buildings have heavy doors.","Talent matters more than age.","He will give up the violin eventually."],"ok":0},{"q":"Why has the family cat moved to the third floor?","opts":["The violin case frightens it.","The family has just moved house.","His early playing sounded terrible.","It follows his young teacher home."],"ok":2}]},{"title":"拖延症的忏悔","text":"I'm writing this instead of finishing my thesis, which should tell you everything. I've always been a champion postponer: I don't avoid work, I avoid starting it. The strange part is that starting is never as bad as the dread of starting. Last month I tried a trick from a podcast — work for only five minutes, then allow myself to quit. Every single day, the five minutes became an hour. My thesis is finally moving. I still don't know whether the trick rewires the brain or just cheats it, and honestly I don't care. If this letter airs, please remind every listener: the task you're avoiding is rarely as heavy as the avoiding itself.","qs":[{"q":"What does the first sentence imply?","opts":["She is procrastinating even while writing this letter.","Her thesis is far too difficult to finish.","She finished the thesis ahead of schedule.","She prefers letters to academic writing."],"ok":0},{"q":"How does the five-minute trick work out for her?","opts":["She still quits after exactly five minutes.","She keeps working far beyond the five minutes.","She only works when the podcast is playing.","She switched to working exactly one hour a day."],"ok":1},{"q":"What is the final reminder to listeners?","opts":["Avoid heavy tasks whenever possible.","Podcasts can rewire your brain.","The dread of a task is heavier than the task itself.","Thesis writing should take no more than a month."],"ok":2},{"q":"How does she feel about not knowing why the trick works?","opts":["She is afraid it may suddenly stop working.","She wants to research it more carefully.","She does not care, as long as it works.","She secretly doubts that it really works."],"ok":2}]},{"title":"外婆的食谱笔记","text":"My grandmother left me three things: a houseplant that refuses to die, a recipe notebook, and her stubbornness. The notebook is the treasure. Her handwriting starts confident and gets shaky toward the end, and the recipes read like letters — 'stir patiently, the soup knows when it's ready.' For years I cooked from apps with precise grams and timers, and my food was fine. Fine. When I follow hers, I burn things, I guess amounts, and somehow the kitchen smells like my childhood. I think the difference is that her recipes assume a person who is paying attention, not a machine executing instructions. Precision is useful; attention is love.","qs":[{"q":"What characterizes the grandmother's recipe notebook?","opts":["Exact measurements and cooking times.","Personal, imprecise instructions full of warmth.","Recipes collected from mobile apps.","A chapter on caring for houseplants."],"ok":1},{"q":"What does 'Precision is useful; attention is love' mean?","opts":["Apps should replace handwritten notes.","Exact numbers matter more than anything else.","Cooking needs care and presence, not just accuracy.","Her grandmother loved precise instruments."],"ok":2},{"q":"What is the writer's attitude toward cooking apps?","opts":["They produce food that is acceptable but lacks something.","They are completely useless.","They are better than her grandmother's recipes.","They helped her recreate her childhood smells."],"ok":0},{"q":"What does the changing handwriting in the notebook reveal?","opts":["She wrote over the years as her strength declined.","She copied the recipes from several different books.","She was angry with the writer near the end.","She gradually learned to write more neatly."],"ok":0}]}];;



  /* ---- 突发插播：热度满格触发，听完限时决定播哪条 ---- */
  var BREAKINGS = [{"tag":"市中心市场火灾","text":"We interrupt the programme. A fire has broken out at the central market on Fifth Avenue. Firefighters say the blaze started in a storeroom shortly before midnight and has spread to two neighbouring buildings. Residents within one kilometre are asked to keep windows closed and stay indoors. Fifth Avenue is closed in both directions, and trams are being diverted through Mill Street.","q":"Which instruction must you repeat to listeners first?","opts":["Trams are running normally through Mill Street.","Close windows and stay indoors within one kilometre.","The fire started in a restaurant kitchen.","Fifth Avenue will reopen before morning."],"ok":1,"react":"Both directions closed, windows shut — got it. We'll repeat that every ten minutes."},{"tag":"全城停电","text":"We have an urgent update. A failure at the eastern power station has left about forty thousand homes without electricity. Engineers say the fault is in a single transformer and should be repaired within two hours. Hospitals and the airport are running on backup generators. Listeners are asked not to call the emergency line unless someone is in danger.","q":"What are listeners being asked to do?","opts":["Report every power cut to the emergency line.","Avoid calling the emergency line unless someone is in danger.","Leave their homes until power returns.","Go to the airport for shelter."],"ok":1,"react":"Forty thousand homes, two hours, and don't jam the emergency line. Clean and clear."},{"tag":"暴雨红色预警","text":"A severe rain warning has been issued for the whole city until six in the morning. Forecasters expect up to eighty millimetres of rain, with the heaviest falls between two and four. Underpasses and the riverside road are likely to flood. Drivers are advised to avoid the low road beside the river, and the last metro service will leave Central Station at half past one.","q":"Which advice is given to drivers?","opts":["Use the riverside road to avoid traffic.","Avoid the low road beside the river.","Drive only after four in the morning.","Take the metro instead of driving."],"ok":1,"react":"Eighty millimetres, low road closed, last train at half one. Read it again after the next record."},{"tag":"食物召回","text":"The health authority has ordered the recall of a brand of smoked cheese sold in supermarkets since Friday. Tests found listeria in two batches, and eleven people have fallen ill. Shoppers who bought the cheese are told to throw it away rather than return it, and to see a doctor if they develop a fever within two weeks. The producer has suspended production.","q":"What should shoppers do with the cheese they bought?","opts":["Return it to the supermarket for a refund.","Throw it away and watch out for a fever.","Freeze it for two weeks before eating.","Cook it thoroughly and eat it."],"ok":1,"react":"Throw it away, don't bring it back to the shop. That's the detail people will miss."},{"tag":"地铁信号故障","text":"We're getting reports of major delays on the northern metro line. A signalling failure between Park Station and the university means trains are running every fifteen minutes instead of every three, and two stations are closed entirely. Replacement buses are operating from Park Station. Commuters are advised to allow an extra forty minutes for the journey this morning.","q":"What is the actual cause of the delays?","opts":["A signalling failure between two stations.","A strike by metro drivers.","Heavy rain flooding the tunnels.","A broken train blocking the platform."],"ok":0,"react":"Signalling, not a strike — half the city will get that wrong by sunrise."}];;


  /* =============================================================
     电台状态
     ============================================================= */
  var RANKS = [
    [0,    "首播中的小台"],
    [200,  "社区频率"],
    [500,  "城市深夜档"],
    [1000, "黄金频道"],
    [2000, "午夜之声"],
    [3200, "省网联播"],
    [5000, "全国深夜档"],
    [7500, "传说级频率"]
  ];

  /* 调频旋钮：频率越高，语速越快、听众收益越高、信号越脆 */
  var FREQS = [
    { f: "88.7", rate: 0.95, mul: 1.0,  sig: 5, tag: "深夜档", hint: "原速 · 信号最稳" },
    { f: "92.1", rate: 1.02, mul: 1.35, sig: 5, tag: "城市线", hint: "略快 · 听众 ×1.35" },
    { f: "95.5", rate: 1.10, mul: 1.9,  sig: 4, tag: "高速路", hint: "偏快 · 信号上限 4" },
    { f: "97.5", rate: 1.20, mul: 2.6,  sig: 4, tag: "短波",   hint: "很快 · 事故更勤" },
    { f: "99.9", rate: 1.34, mul: 3.6,  sig: 3, tag: "极频",   hint: "极限 · 信号上限 3" }
  ];
  function FQ() { return FREQS[Math.max(0, Math.min(FREQS.length - 1, store.freq | 0))]; }
  function wxSig() {
    var s = WX().sig;
    if (s < 0 && store.night.cur > 4) s = Math.ceil(s / 2);   // 第四夜后：天气信号损失减半
    return s;
  }
  function sigMax() { return Math.max(2, FQ().sig + (store.upg.console || 0) + wxSig()); }

  /* 设备间：赞助金消费，越往后越贵 */
  var GEAR = [
    { k: "console", ico: "🎛", n: "调音台", d: "信号上限 +1 / 级", cost: [120, 260, 480] },
    { k: "antenna", ico: "📡", n: "定向天线", d: "答错有 25/45/65% 概率不扣信号", cost: [100, 220, 420] },
    { k: "headset", ico: "🎧", n: "监听耳机", d: "每档开播多攒 1 格热度 / 级", cost: [80, 180, 360] },
    { k: "tape",    ico: "📼", n: "磁带机", d: "点播单容量 +10 / 级", cost: [60, 140, 300] }
  ];
  function gearLv(k) { return store.upg[k] || 0; }
  function queueCap() { return 30 + gearLv("tape") * 10 + (store.night.cur > 3 ? 15 : 0); }

  /* ---------- 夜间天气：每夜一种，改节目池、信号、收益、事故率 ---------- */
  var WEATHERS = {
    clear: { ico: "🌙", n: "晴夜", d: "风平浪静，一切照常。",
             pool: null, sig: 0, gain: 1, crisis: 1, req: 1, cls: "" },
    rain:  { ico: "🌧", n: "雨夜", d: "雨水打在窗上，写信的人变多了。",
             pool: ["letter", "letter", "news", "call"], sig: 0, gain: 1.15, crisis: 1, req: 1.4, cls: "wx-rain" },
    fog:   { ico: "🌫", n: "雾夜", d: "雾吃掉一格信号，赞助商却愿意多付。",
             pool: null, sig: -1, gain: 1, crisis: 1, sponsor: 1.35, cls: "wx-fog" },
    hush:  { ico: "🌑", n: "静默夜", d: "全城的电话都安静了，只剩快讯和来信。",
             pool: ["news", "letter", "news", "letter"], sig: 0, gain: 1.1, crisis: 0.6, cls: "wx-hush" },
    black: { ico: "🕯", n: "停电夜", d: "街区停电，信号只剩一点，可每一句都值双倍。",
             pool: null, sig: -2, gain: 2, crisis: 2, cls: "wx-black" },
    storm: { ico: "🌪", n: "台风夜", d: "台风过境，全城只剩你的频率还在响。",
             pool: null, sig: -1, gain: 1.6, crisis: 2.6, cls: "wx-storm" }
  };
  function WX() { return WEATHERS[store.wx] || WEATHERS.clear; }

  /* ---------- 夜班生涯：七夜，每夜一段剧情 + 一个目标 ---------- */
  var NIGHTS = [
    { i: 1, wx: "clear", title: "第一夜 · 接过钥匙",
      open: "朋友把钥匙塞进你手里，指了指那台旧发射机。\u201c撑过七夜，这地方就是你的。\u201d" +
            "他没说第七夜之后会发生什么，转身就走了。\n" +
            "你在控制台前坐下，红灯亮起来——外面还有三十二个人没睡。",
      goal: { k: "shows", n: 3, txt: "撑满 3 档节目" },
      unlock: "开场曲《夜航》" },

    { i: 2, wx: "rain", title: "第二夜 · 雨里的电话",
      open: "下雨了。你原以为这种夜里没人会打电话，结果热线一直亮着——淋湿的人特别想说话。\n" +
            "桌上压着一张便签：听众过三百，台里就能申请第一笔广告费。",
      goal: { k: "listen", n: 120, txt: "今晚听众增加 120" },
      unlock: "雨夜收听加成：雨夜收益再 +10%" },

    { i: 3, wx: "hush", title: "第三夜 · 没人打电话",
      open: "今晚安静得反常。整座城市像是睡着了，热线一次都没响。\n" +
            "你翻出前两夜记下的本子——那些没听清的句子，还留着一堆。",
      goal: { k: "req", n: 1, txt: "清掉 1 条听众点播" },
      unlock: "磁带机扩容：点播单容量 +15" },

    { i: 4, wx: "fog", title: "第四夜 · 雾里的频率",
      open: "雾把整条街吞了。发射机的指针在抖，信号比平时脆。\n" +
            "但守夜的人说，雾夜拧高一点频率，能穿出去——也更容易翻车。",
      goal: { k: "highfreq", n: 1, txt: "在 95.5 以上频率播完 1 档" },
      unlock: "频率校准：天气造成的信号损失减半" },

    { i: 5, wx: "clear", title: "第五夜 · 一个字都不能错",
      open: "有家唱片公司的人今晚在听。他们说想找一个\u201c靠谱\u201d的深夜档做联播。\n" +
            "你把手放在推子上，告诉自己：这一档，一个字都不能听错。",
      goal: { k: "perfect", n: 1, txt: "零失误播完 1 档" },
      unlock: "联播资格：听众收益永久 ×1.15" },

    { i: 6, wx: "fog", title: "第六夜 · 账本上的红字",
      open: "账本翻到最后，红字比黑字多。房东下午来过一趟，什么也没说，只是看了看天花板漏水的地方。\n" +
            "赞助金是唯一能续命的东西。今晚得多赚一点。",
      goal: { k: "sponsor", n: 400, txt: "攒到 400 赞助金" },
      unlock: "赞助商名录：每档结算额外 +30 赞助金" },

    { i: 7, wx: "storm", title: "第七夜 · 台风夜",
      open: "台风来了。全城的电台一个接一个熄了灯，只剩你这一条频率还在响。\n" +
            "朋友说的第七夜就是这个意思——不是考验你能不能播，是考验你还能不能停不下来。\n" +
            "控制台上压着一张纸，是他的字：\u201c连播四档，中间别断。\u201d",
      goal: { k: "streak", n: 4, txt: "连播 4 档不掉信号" },
      unlock: "结局 · 这家电台归你了" }
  ];

  /* 每夜三幕剧情：点击「继续」逐段推进，随时可以跳过 */
  var STORY_ACTS = {
    1: [
      "朋友把钥匙塞进你手里，指了指那台旧发射机。“撑过七夜，这地方就是你的。”\n他没说第七夜之后会发生什么，转身就走了。",
      "控制台比照片上旧。推子边缘磨得发亮，是无数只手滑过留下的痕迹。你把背包放在地上，没敢放到台面上。\n调音台上贴着一张手写标签：耳返别戴太久，会听不见自己。",
      "第一通电话进来的时候，你还不知道该说什么。听筒里是个送外卖的年轻人，说刚送完最后一单，想听一首歌再回家。\n你按下直播键，红灯亮起。\n“这里是 88.7，深夜档。”你的声音在耳机里回了一下，像另一个人在说话。"
    ],
    2: [
      "下雨了。你原以为这种夜里没人会打电话，结果热线一直亮着——淋湿的人特别想说话。\n桌上压着一张便签：听众过三百，台里就能申请第一笔广告费。",
      "两点半，热线开始排队。有人只是想听别人说说话，有人把手机贴在窗上让你听雨。\n你学会了在接起之前先吸一口气——那口气很重要，听众听得出来你慌不慌。",
      "三点四十，雨小了一点。一个女孩说她明天要去面试，问你能不能放一首不会让她哭的歌。\n你放了。她听完，说了声谢谢，挂了。\n你在本子上写：今晚有十九个人，需要一个不认识的电台主播。"
    ],
    3: [
      "今晚安静得反常。整座城市像是睡着了，热线一次都没响。\n你翻出前两夜记下的本子——那些没听清的句子，还留着一堆。",
      "你把听错的句子一条条抄在白板上：读一句，回放录音，再读一遍。\n窗外的路灯坏了一盏，屋里只剩调音台的灯还亮着。",
      "凌晨三点十七分，电话响了。\n是个男人的声音，他说他是这台发射机的修理工，已经退休十年。昨晚路过，看见灯还亮着。\n“还有人听吗？”他问。\n你说有。他在那头沉默了很久，说：“那就好。”"
    ],
    4: [
      "雾把整条街吞了。发射机的指针在抖，信号比平时脆。\n但守夜的人说，雾夜拧高一点频率，能穿出去——也更容易翻车。",
      "雾从街口漫上来，能见度不到十米。指针抖得像有人在那头敲管子。\n你想起便签上那句话：雾夜拧高一点，能穿出去。\n你把手放在旋钮上，停了三秒。",
      "95.5，声音开始发虚。96.3，又稳回来一点。\n有一瞬间，频率里混进了别人的声音——另一个电台的老歌，隔着雾飘过来，像隔着一堵墙。\n你没有调走，让它响了两句，才推回自己的频道。"
    ],
    5: [
      "有家唱片公司的人今晚在听。他们说想找一个“靠谱”的深夜档做联播。\n你把手放在推子上，告诉自己：这一档，一个字都不能听错。",
      "名片就压在键盘下面，你没敢动它。\n下午他们来过一趟，两个人：一个一直在看天花板，另一个一直在看你的手。走的时候留下一句：“今晚我们听。”",
      "推子推上去的时候，你的手是干的。\n这一档你一题都没错。收尾时你自己都没察觉，直到最后一个音落下去，才发现后背全湿了。\n后来你在本子上只写了四个字：今晚没停。"
    ],
    6: [
      "账本翻到最后，红字比黑字多。房东下午来过一趟，什么也没说，只是看了看天花板漏水的地方。\n赞助金是唯一能续命的东西。今晚得多赚一点。",
      "你把账单一张张摊在台面上算：广告费、电费、那台老发射机的维修费。\n红字比黑字多，差一点，就差一点点。\n你给自己倒了杯凉水，喝完继续播。",
      "凌晨两点，一通电话打进来，说想投一条广告，卖橘子的，预算很少。\n你说可以。对方愣了一下：“你们深夜档真的有人听吗？”\n你说有。他说：“那行，我信你。”"
    ],
    7: [
      "台风来了。全城的电台一个接一个熄了灯，只剩你这一条频率还在响。\n朋友说的第七夜就是这个意思——不是考验你能不能播，是考验你还能不能停不下来。\n控制台上压着一张纸，是他的字：“连播四档，中间别断。”",
      "台风把电线刮断了两次，备用电源只撑得住一个小时。\n你算过：四档节目，每一档都可能在半路断电。\n楼下的水已经漫到台阶，你听见有人在喊，也听见有收音机在响——是你的频率。",
      "第三档结束的时候，备用电源的红灯开始闪。\n你想起朋友那句话：不是考验你能不能播，是考验你还能不能停不下来。\n你把手放在推子上，没有抬起来。"
    ]
  };

  function nightNow() { return NIGHTS[Math.min(store.night.cur - 1, NIGHTS.length - 1)]; }
  function nightCleared() { return store.night.cur > NIGHTS.length; }

  /* ---------- 常驻搭档 ---------- */
  var CASTS = [
    { k: "none", ico: "🚪", n: "一个人播", role: "独自主持",
      d: "没有搭档。安静，也没人帮。", perk: "-", perkTxt: "无被动" },
    { k: "laozhang", ico: "🔧", n: "老张", role: "退休工程师",
      d: "事故来了免费帮你挡一次／夜。", perk: "crisis", perkTxt: "每夜免一次事故伤害" },
    { k: "xiaoman", ico: "🎬", n: "小满", role: "实习编导",
      d: "每档第一次答错，她替你把信号扛下来。", perk: "hint", perkTxt: "每档免扣一次信号" },
    { k: "adou", ico: "🎙", n: "阿豆", role: "话痨实习生",
      d: "每档开播先把控台气氛炒热。", perk: "heat", perkTxt: "每档开播 +1 格热度" }
  ];
  function CAST() {
    for (var i = 0; i < CASTS.length; i++) if (CASTS[i].k === store.cast.k) return CASTS[i];
    return CASTS[0];
  }
  function bondLv() { return Math.floor((store.cast.bond || 0) / 8); }

  /* 搭档的随口话（只做文字，不占语音资源） */
  var CASTTALK = {
    laozhang: ["推子往上抬一点点，信号虚。", "这台机器比我岁数还大，但它没死。",
               "外面风大，我把线又捆了一道。", "别慌，断电了我这儿还有备用电瓶。"],
    xiaoman: ["你在犹豫的时候，听众也在犹豫。", "这段别剪，留着才像真的。",
              "刚才那句我记下来了，回头复盘。", "再加一分钟，外面还有人没睡。"],
    adou: ["全场安静——主播要说话了！", "热线已经排到第四通了。",
           "刚才有人在评论区问你是不是真人。", "今晚这个节奏，我服。"]
  };

  /* ---------- 节目顺序：只留"接着上一档"的小联动（编排板已撤，不再有恒定加成） ---------- */
  function planEffects(plan) {
    var out = [];
    for (var i = 0; i < plan.length; i++) out.push({ mul: 1, heat: 0, shield: false, lowSig: false, note: "" });
    for (var j = 1; j < plan.length; j++) {
      var a = plan[j - 1], b = plan[j];
      if (a === "news" && b === "call") { out[j].heat += 1; out[j].note = "热点跟进 +1 热度"; }
      else if (a === "letter" && b === "call") { out[j].shield = true; out[j].note = "回应听众 免扣一次"; }
    }
    return out;
  }
  function loadStore() {
    try {
      var cur = localStorage.getItem(STORE_KEY);
      if (cur) return JSON.parse(cur) || {};
      var old = localStorage.getItem(LEGACY_KEY);        // 旧版存档：读出来升到 v2 并回写
      if (old) {
        var o = JSON.parse(old) || {};
        o.schema = 2;
        try { localStorage.setItem(STORE_KEY, JSON.stringify(o)); } catch (e) {}
        return o;
      }
    } catch (e) { /* 存档损坏就当新号开播，原数据不覆盖 */ }
    return {};
  }
  var store = loadStore();
  store.listeners = store.listeners == null ? 32 : store.listeners;
  store.streak = store.streak || 0;
  store.lastDay = store.lastDay || "";
  store.plays = store.plays || 0;
  store.best = store.best || 0;
  store.stats = store.stats || {};
  ["maxShow", "perfect", "breaks", "warmRight", "brkSeen"].forEach(function (k) {
    store.stats[k] = store.stats[k] || 0;
  });
  /* 调查特辑存档：和直播档位/计分/进度完全分开，有自己的键 */
  store.ach = store.ach || {};                          // id -> 解锁日期
  store.daily = store.daily || null;                    // {date,right,asked,grade}
  store.freq = typeof store.freq === "number" ? store.freq : 0;   // 当前频率档位
  store.queue = store.queue || [];                      // 听众点播单（错题回流）
  store.sponsor = store.sponsor || 0;                   // 赞助金：买设备用
  store.upg = store.upg || {};                          // 设备等级
  store.stats.requests = store.stats.requests || 0;     // 清掉多少条点播
  store.stats.crisis = store.stats.crisis || 0;         // 处理过多少起事故
  store.stats.wxSeen = store.stats.wxSeen || {};        // 见过的天气
  store.stats.arc = store.stats.arc || 0;               // 排出过多少次叙事弧
  store.wx = store.wx || "clear";                       // 今夜天气
  store.words = store.words || [];                      // 生词本：{w,ipa,pos,mean,ctx,note,err,box,due}
  store.hist = store.hist || [];                        // 每档战绩 {d,r,a}，复盘折线用
  store.recaps = store.recaps || [];                    // 复盘台：最近几档的稿子留底（快讯/来信/对谈）
  store.schema = 2;
  store.seenWords = store.seenWords || {};              // 已提示过的词，避免重复弹卡
  store.muted = !!store.muted;                          // 静音开关（只关声音，不影响流程）
  if (store.liteAudio === undefined) store.liteAudio = null;  // 音质：null=自动 / true=省流 / false=高清
  // 编排板已从界面撤掉：节目表由台里定。开场固定是「一通电话 / 一封来信」这类能直接答的档，
  // 快讯永远排在第 2、3 档——它没有选项，放在开场新手会不知道做什么
  if (!(store.plan && store.plan.length === 3)) {
    var pFirst = Math.random() < 0.5 ? "call" : "letter";
    var pRest = ["call", "news", "letter"].filter(function (t) { return t !== pFirst; });
    if (Math.random() < 0.5) pRest.reverse();
    store.plan = [pFirst].concat(pRest);
  }
  store.cast = store.cast || { k: "none", bond: 0 };    // 常驻搭档
  store.night = store.night || { cur: 1, done: [], log: [] };  // 夜班生涯进度
  store.night.done = store.night.done || [];
  store.night.log = store.night.log || [];
  function save() { try { localStorage.setItem(STORE_KEY, JSON.stringify(store)); } catch (e) {} }
  save();
  normQueue();          // 老存档里的点播条目补上 err / stage，之后按新规则排队
  function rankOf(n) {
    var r = RANKS[0], next = null;
    for (var i = 0; i < RANKS.length; i++) {
      if (n >= RANKS[i][0]) r = RANKS[i];
      else { next = RANKS[i]; break; }
    }
    return { cur: r, next: next };
  }
  /* 本地日期：每日挑战与连续打卡按本地零点换天（原先用 UTC，早上 8 点才换天） */
  function dstr(d) { return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  function todayStr() { return dstr(new Date()); }
  function yesterdayStr() { var d = new Date(); d.setDate(d.getDate() - 1); return dstr(d); }
  function touchStreak() {
    var t = todayStr();
    if (store.lastDay === t) return;
    store.streak = store.lastDay === yesterdayStr() ? store.streak + 1 : 1;
    store.lastDay = t; save();
  }

  /* =============================================================
     语音：预生成 neural 语音包优先，缺片回退系统 TTS
     ============================================================= */
  var AMAP = window.AUDIO_MAP || {};
  var hasTTS = ("speechSynthesis" in window);
  var voices = [], vMain = null, vAlt = null;
  var speakTimer = null, playToken = 0, speaking = false;
  var speakOnEnd = null;          // 当前段的收尾回调：快进时由 skipSpeech 兑现
  var audioEl = new Audio();
  // metadata 就够：每条只有几秒，auto 会在切档时白下整段；Chrome 在省流模式下本来也会强制降到 none
  audioEl.preload = "metadata";
  audioEl.muted = !!store.muted;
  function hasPack() { for (var k in AMAP) return true; return false; }

  function pickVoices() {
    if (!hasTTS) return;
    voices = speechSynthesis.getVoices().filter(function (v) { return /^en/i.test(v.lang); });
    vMain = voices.find(function (v) { return /en[-_]US/i.test(v.lang) && /google/i.test(v.name); }) ||
      voices.find(function (v) { return /en[-_]US/i.test(v.lang); }) ||
      voices.find(function (v) { return /en[-_]GB/i.test(v.lang); }) || voices[0] || null;
    vAlt = voices.find(function (v) { return v !== vMain && /female|zira|samantha|google/i.test(v.name); }) ||
      voices.find(function (v) { return v !== vMain; }) || null;
    $("ttsWarn").hidden = !!vMain || hasPack();
  }
  if (hasTTS) { pickVoices(); speechSynthesis.onvoiceschanged = pickVoices; }
  if (hasPack()) $("ttsWarn").hidden = true;
  else if (!hasTTS) $("ttsWarn").hidden = false;

  var vuEls = [], vuAnalyser = null, vuData = null, vuRaf = 0;
  (function () {
    var vu = $("vu");
    for (var i = 0; i < 26; i++) {
      var b = document.createElement("i");
      b.style.animationDelay = (i * 0.045).toFixed(2) + "s";
      b.style.animationDuration = (0.42 + (i % 5) * 0.07).toFixed(2) + "s";
      vu.appendChild(b); vuEls.push(b);
    }
  })();
  // 真实电平表：把 audioEl 接进 WebAudio 图，用波形数据算 RMS。
  // 注意 createMediaElementSource 一个元素只能建一次，且必须接回 destination，否则整段语音会被静音。
  function ensureVu() {
    if (vuAnalyser) return true;
    // file:// 下 createMediaElementSource 会因 CORS 限制输出全零（且把语音静音），
    // 所以本地双击打开一律退回 CSS 假动画，只有线上 http(s) 才接真实电平。
    if (location.protocol === "file:") return false;
    var c = ac(); if (!c) return false;
    var src = null;
    try {
      src = c.createMediaElementSource(audioEl);
      vuAnalyser = c.createAnalyser();
      vuAnalyser.fftSize = 256;
      vuAnalyser.smoothingTimeConstant = 0.7;
      vuData = new Uint8Array(vuAnalyser.fftSize);
      src.connect(vuAnalyser);
      vuAnalyser.connect(c.destination);
      return true;
    } catch (e) {
      // 一旦接管了 audioEl 的输出，就必须接回扬声器，否则整段语音会彻底静音
      if (src) { try { src.connect(c.destination); } catch (e2) {} }
      vuAnalyser = null; vuData = null;
      return false;
    }
  }
  function vuTick() {
    if (!vuAnalyser || !speaking) { vuRaf = 0; return; }
    vuAnalyser.getByteTimeDomainData(vuData);
    var sum = 0;
    for (var k = 0; k < vuData.length; k++) {
      var v = (vuData[k] - 128) / 128;
      sum += v * v;
    }
    var rms = Math.sqrt(sum / vuData.length);
    var lvl = Math.min(1, rms * 5.5);
    var n = vuEls.length;
    for (var i = 0; i < n; i++) {
      var shape = 1 - Math.abs(i - (n - 1) / 2) / (n * 0.62);   // 中高两低，像频谱包络
      var jit = 0.82 + Math.random() * 0.3;
      var h = 4 + lvl * shape * jit * 24;
      vuEls[i].style.height = (h < 4 ? 4 : h).toFixed(1) + "px";
    }
    vuRaf = requestAnimationFrame(vuTick);
  }
  // on: false | "real"（有语音包，走真实振幅）| "fake"（TTS 回退，保留原动画）
  function setVu(on) {
    var vu = $("vu");
    vu.classList.toggle("on", !!on);
    var real = on === "real" && ensureVu();
    vu.classList.toggle("real", real);
    if (real) { if (!vuRaf) vuRaf = requestAnimationFrame(vuTick); }
    else {
      if (vuRaf) { cancelAnimationFrame(vuRaf); vuRaf = 0; }
      for (var i = 0; i < vuEls.length; i++) vuEls[i].style.height = "";
    }
  }

  function stopSpeak() {
    playToken++;
    try { audioEl.pause(); audioEl.currentTime = 0; } catch (e) {}
    if (hasTTS && window.speechSynthesis) speechSynthesis.cancel();
    if (speakTimer) { clearTimeout(speakTimer); speakTimer = null; }
    speaking = false; setVu(false);
    speakOnEnd = null;
  }
  /* 快进这句：立刻结束当前段并触发它原本的 onend，让流程照常往下走。
     不复用 stopSpeak——那边会作废回调，快进要的正是把回调兑现。 */
  function skipSpeech() {
    var cb = speakOnEnd;
    if (!speaking && !cb) return false;
    speakOnEnd = null;
    playToken++;                       // 旧播放的迟到回调全部作废
    try { audioEl.onended = null; audioEl.pause(); audioEl.currentTime = 0; } catch (e) {}
    if (hasTTS && window.speechSynthesis) speechSynthesis.cancel();
    if (speakTimer) { clearTimeout(speakTimer); speakTimer = null; }
    speaking = false; setVu(false);
    repLabel("↻ 重听");
    if (cb) { try { cb(); } catch (e) {} }
    return true;
  }
  function ttsPlay(text, opt, fin) {
    if (!hasTTS || !window.speechSynthesis) { audioFail("这台设备放不出这段录音，也缺语音包"); fin(); return; }
    speechSynthesis.cancel();
    var u = new SpeechSynthesisUtterance(text);
    var v = opt.alt && vAlt ? vAlt : vMain;
    if (v) u.voice = v;
    u.lang = (v && v.lang) || "en-US";
    u.rate = opt.rate || 0.95;
    u.volume = store.muted ? 0 : 1;
    u.onend = fin;
    u.onerror = function (ev) {
      var er = (ev && ev.error) || "";
      // cancel()/换句会发 interrupted，别把正常打断当成播放失败
      if (er && er !== "interrupted" && er !== "canceled") audioFail("语音合成失败：" + er);
      fin();
    };
    window.__mfKeepU = u;
    setTimeout(function () { speechSynthesis.speak(u); }, 60);
  }
  /* 播放失败：重听键就地变成「⚠ 重试这段」，稿面同时给文字+形状提示 */
  function audioFail(msg) {
    if (!speaking) return;   // 已经停了/换了句：迟到的错误别再糊到界面上
    var b = $("btnRep");
    if (b && !b.hidden) {
      b.classList.add("fail");
      b.textContent = "⚠ 重试这段";
      b.title = msg || "这段录音没放出来，点一下重试";
    }
    var fb = $("feedback");
    if (fb) {
      // 题目重渲染会顺手把 feedback 清掉，所以晚一拍再补一次，失败提示别一闪就没
      var failHTML = '<span class="no">✕ 这段录音没放出来</span> <span class="d">点「⚠ 重试这段」，或先看文字稿继续。</span>';
      fb.hidden = false;
      fb.innerHTML = failHTML;
      setTimeout(function () {
        if (b && b.classList.contains("fail")) { fb.hidden = false; fb.innerHTML = failHTML; }
      }, 140);
    }
    var fn = $("failNote");
    if (fn) fn.hidden = false;
  }
  function audioOk() {
    var b = $("btnRep");
    if (b && b.classList.contains("fail")) {
      b.classList.remove("fail");
      b.textContent = "↻ 重听";
      b.removeAttribute("title");
    }
    var fn = $("failNote");
    if (fn) fn.hidden = true;
  }
  /* voice: caller | host | news | letter | word */
  /* 音质分级：省流库 audio-lite/（句子 32k、单词 40k），高清库 audio/（48k）
     默认按网络自动选；用户可以在顶栏 📶 按钮上手动锁定 */
  function liteAuto() {
    var c = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    if (!c) return false;                       // Firefox / Safari 没有这个接口，按高清走
    if (c.saveData) return true;                // 系统开了省流模式
    var et = c.effectiveType || "";
    return et === "slow-2g" || et === "2g" || et === "3g";
  }
  function liteOn() {
    if (store.liteAudio === null || store.liteAudio === undefined) return liteAuto();
    return !!store.liteAudio;
  }
  function audDir() { return liteOn() ? "audio-lite/" : "audio/"; }

  /* 后台补缓存：播完之后再单独 fetch 整条（不带 Range，拿到 200 完整响应才入缓存）。
     媒体元素自己的请求是 206 分片，进不了 Cache Storage，所以必须这样补。
     只在 http(s) 下做；file:// 没有 Cache API + SW，直接跳过。 */
  var WARM = { cap: 20, used: 0 };
  function warmCache(url) { /* 小工具：离线缓存已移除 */ }

  // 操作键「重听」在播放中兼作「快进这句」：不新增键位，390 宽不挤
  function repLabel(text) {    var b = $("btnRep");
    if (!b || b.classList.contains("fail") || b.getAttribute("data-warn")) return;
    b.textContent = text;
  }

  /* ---- 答错台阶：一句中文点拨（按英文句子里的信号词判定，通用、不写死题库） ---- */
  function chineseTip(en) {
    var s = String(en == null ? "" : en);
    var L = " " + s.toLowerCase() + " ";
    if (/\b(but|however|though|although|instead|actually)\b/.test(L))
      return "关键在 but / however 后面：转折之后才是他真正的意思，前半句多半是铺垫。";
    if (/\b(because|since|so that|that's why)\b/.test(L))
      return "关键在 because：先抓住原因，题目问的往往是原因，不是结果。";
    if (/\b(not|never|no longer|nothing|nobody|none|neither)\b/.test(L))
      return "句子里藏着否定词（not / never / no longer）：听力最容易漏的就是它，答案常跟否定的对象相反。";
    if (/\b(if|unless|would|could|should have|might)\b/.test(L))
      return "这是条件或虚拟语气：注意 if 后面成立时主句才发生，别把假设听成事实。";
    if (/\b(\d+|two|three|four|five|six|seven|eight|nine|ten|eleven|twice|once|half)\b/.test(L))
      return "句子里有数字或次数：注意它修饰的是什么，考点通常就落在这一小段。";
    if (/\?\s*$/.test(s.trim()))
      return "他在提问：回应要接住他的问题，而不是复述他说过的话。";
    return "关键通常在最后半句：英语里结论、态度和真正的意图，习惯放在句末。";
  }
  /* 把「看原文 · 点拨」挂到当前反馈行后面；en 是这一段的英文原文 */
  function fbAttachHint(fb, en) {
    if (!fb || !en) return;
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "fb-more";
    btn.textContent = "👁 看原文 · 点拨";
    var box = document.createElement("div");
    box.className = "fb-x";
    box.hidden = true;
    box.innerHTML = '<div class="fb-en">' + esc(en) + "</div>" +
      '<div class="fb-zh">💡 ' + esc(chineseTip(en)) + "</div>";
    btn.onclick = function () {
      box.hidden = !box.hidden;
      btn.textContent = box.hidden ? "👁 看原文 · 点拨" : "🔼 收起原文";
      SFX.tick();
    };
    fb.appendChild(btn);
    fb.appendChild(box);
  }

  function speak(text, opt) {
    opt = opt || {};
    opt.rate = (opt.rate || 0.95) * (opt.raw ? 1 : FQ().rate / 0.95);   // 频率越高，说得越快；复盘台按 original 语速（raw）
    var clip = AMAP[(opt.voice || "caller") + "|" + text];
    stopSpeak();
    audioOk();
    var my = playToken, done = false;
    speaking = true;
    speakOnEnd = opt.onend || null;
    if (LIVE && LIVE.on && !LIVE.taste) repLabel("⏩ 快进这句");
    else repLabel("↻ 重听");            // 试听档 / 非直播朗读：保持纯重听，别留上一档的「快进」字样
    function fin() {
      if (done || my !== playToken) return;
      done = true; speaking = false; setVu(false);
      speakOnEnd = null;
      if (speakTimer) { clearTimeout(speakTimer); speakTimer = null; }
      repLabel("↻ 重听");
      opt.onend && opt.onend();
    }
    var est = Math.min(200, text.split(/\s+/).length / 2.5) * 1000 / (opt.rate || 1) + 5000;
    speakTimer = setTimeout(fin, est);
    if (clip) {
      setVu("real");                       // 有语音包：26 根条跟真实振幅跳
      audioEl.onended = fin;
      audioEl.onerror = function () {
        if (my !== playToken) return;
        // 省流库缺这一条 → 退回高清库；高清也放不出来才交给 TTS
        if (liteOn() && audioEl.getAttribute("data-fb") !== "1") {
          audioEl.setAttribute("data-fb", "1");
          audioEl.src = "audio/" + clip;
          var p2 = audioEl.play();
          if (p2 && p2.catch) p2.catch(function () { if (my === playToken) ttsPlay(text, opt, fin); });
          return;
        }
        audioEl.removeAttribute("data-fb");
        ttsPlay(text, opt, fin);
      };
      audioEl.removeAttribute("data-fb");
      audioEl.src = audDir() + clip;
      audioEl.playbackRate = Math.max(0.68, Math.min(1.75, (opt.rate || 0.95) / 0.95));
      var p = audioEl.play();
      if (p && p.catch) p.catch(function () { if (my === playToken) ttsPlay(text, opt, fin); });
      warmCache(audioEl.src);              // 播完后台补进离线缓存（仅 http(s)）
      return;
    }
    setVu("fake");                         // TTS 回退：保留原来的呼吸动画
    ttsPlay(text, opt, fin);
  }

  /* =============================================================
     音效（WebAudio 合成，零外部文件）
     ============================================================= */
  var actx = null;
  function ac() {
    if (!actx) {
      var C = window.AudioContext || window.webkitAudioContext;
      if (!C) return null;
      try { actx = new C(); } catch (e) { return null; }
    }
    if (actx.state === "suspended") actx.resume();
    return actx;
  }
  function tone(freq, dur, type, vol, delay) {
    if (store.muted) return;
    var c = ac(); if (!c) return;
    var t0 = c.currentTime + (delay || 0);
    var o = c.createOscillator(), g = c.createGain();
    o.type = type || "sine"; o.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol || 0.06, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(c.destination); o.start(t0); o.stop(t0 + dur + 0.02);
  }
  var SFX = {
    onair: function () { tone(196, 0.5, "sine", 0.05); tone(294, 0.5, "sine", 0.035, 0.05); tone(392, 0.7, "sine", 0.03, 0.12); },
    good:  function () { tone(880, 0.1, "sine", 0.05); tone(1320, 0.16, "sine", 0.04, 0.07); },
    bad:   function () { tone(180, 0.2, "sawtooth", 0.035); tone(135, 0.24, "sawtooth", 0.03, 0.06); },
    tick:  function () { tone(1200, 0.05, "square", 0.02); },
    // 热度攒满：上行三连音
    heat:  function () { tone(523, 0.12, "triangle", 0.045); tone(659, 0.12, "triangle", 0.045, 0.11); tone(880, 0.3, "triangle", 0.05, 0.22); },
    // 突发插播：两声警报
    alarm: function () { tone(740, 0.18, "square", 0.04); tone(740, 0.18, "square", 0.04, 0.26); },
    // 成就
    ach:   function () { tone(784, 0.1, "sine", 0.05); tone(1046, 0.1, "sine", 0.05, 0.1); tone(1318, 0.28, "sine", 0.05, 0.2); }
  };

  /* =============================================================
     工具
     ============================================================= */
  function show(id) {
    document.querySelectorAll(".screen").forEach(function (s) { s.classList.remove("is-active"); });
    $(id).classList.add("is-active");
  }
  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
  function shuffle(a) {
    a = a.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function norm(s) { return (s || "").toLowerCase().replace(/\s+/g, " ").trim(); }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }

  /* =============================================================
     顶栏 / 台标
     ============================================================= */
  function setOnAir(on) {
    var c = $("onairChip");
    c.classList.toggle("idle", !on);
    c.innerHTML = "<i></i>" + (on ? "ON AIR" : "OFF AIR");
    // 机柜上的红灯跟顶栏同步：亮 = 正在直播
    var lamp = $("boothLamp");
    if (lamp) {
      lamp.classList.toggle("on", on);
      var lb = lamp.querySelector("b");
      if (lb) lb.textContent = on ? "ON AIR" : "OFF AIR";
    }
  }
  /* 直播间的反馈闪烁只落在直播区（首页窗景不跟着闪） */
  function boothClearFlash() {
    var b = $("boothLive");
    if (b) b.classList.remove("flash-ok", "flash-no");
  }
  function boothFlash(ok) {
    var b = $("boothLive");
    if (!b) return;
    b.classList.remove("flash-ok", "flash-no");
    if (wxReduce) return;                     // 减少动态效果：不抖，反馈只靠文字与选项边框
    void b.offsetWidth;
    b.classList.add(ok ? "flash-ok" : "flash-no");
  }
  function setClock() {
    var d = new Date();
    $("clock").textContent = ("0" + d.getHours()).slice(-2) + ":" + ("0" + d.getMinutes()).slice(-2);
  }
  setClock(); setInterval(setClock, 15000);

  function updateAud() {
    $("audNum").textContent = store.listeners;
    $("lmAud").textContent = store.listeners + " 听众";
  }
  /* 听众收益总倍率：频率 × 天气 × 编排 × 生涯解锁 */
  function gainMul() {
    var m = FQ().mul * (WX().gain || 1) * (LIVE.planMul || 1);
    if (store.night.cur > 5) m *= 1.15;                                  // 第五夜通关：联播资格
    if (store.wx === "rain" && store.night.cur > 2) m *= 1.1;            // 第二夜通关：雨夜加成
    var bl = bondLv();
    if (bl > 0) m *= 1 + 0.03 * bl;                                      // 搭档默契：每级听众收益 +3%
    var cm = comboMul(LIVE.combo || 0);                                  // 黄金连击：5/10/15 连加码
    if (cm > 1) m *= cm;
    return m;
  }
  function gain(n) {
    // 正向收益按倍率放大；扣减不放大（信号上限已经变脆了）
    var d = n > 0 ? Math.round(n * gainMul()) : Math.round(n);
    store.listeners = Math.max(0, store.listeners + d);
    if (n > 0) {
      var sm = 0.6 * (WX().sponsor || 1);
      store.sponsor += Math.round(n * sm);   // 表现好 → 赞助商续约
      if (LIVE.night && d > 0) LIVE.night.cnt.listen += d;
    }
    if (LIVE.on) LIVE.delta += d;
    save(); updateAud();
  }
  function refreshHome() {
    // 首屏两态：没打完七夜 → 只看开播 + 便签 + 玩法入口；七夜撑完 → 便签和续播让位给元进度
    $("s-home").classList.toggle("is-vet", nightCleared());
    buildSpectro();
    renderFreq(); renderGear(); renderWeather(); renderNight(); renderCast();
    renderScrib();
    $("btnQueue").textContent = "📮 点播单" + (store.queue.length ? " (" + store.queue.length + ")" : "");
    $("stListeners").innerHTML = store.listeners + "<small>听众</small>";
    var r = rankOf(store.listeners);
    $("stTitle").textContent = r.cur[1];
    $("stStreak").textContent = store.streak > 0 ? "连续播报 " + store.streak + " 天 🔥" : "";
    if (r.next) {
      var p = (store.listeners - r.cur[0]) / (r.next[0] - r.cur[0]) * 100;
      $("stBar").style.width = Math.max(3, p) + "%";
      $("stNext").textContent = "下一档位「" + r.next[1] + "」还差 " + (r.next[0] - store.listeners) + " 位听众";
    } else {
      $("stBar").style.width = "100%";
      $("stNext").textContent = "已到顶。这台深夜电台，是你的传说了。";
    }
    $("miniStats").innerHTML =
      "<span>累计开播 <b>" + store.plays + "</b> 档</span>" +
      "<span>词库 <b>" + DECK.length + "</b> 词</span>" +
      "<span>对谈 <b>" + CALLS.length + "</b> · 快讯 <b>" + NEWS.length + "</b> · 来信 <b>" + LETTERS.length + "</b>" +
      " · 一轮 <b>" + (CALLS.length + NEWS.length + LETTERS.length) + "</b> 档不重样</span>";
    // 存档续播按钮：七夜撑完就不再摆「继续直播」，只剩自由开播
    if (store.live && !nightCleared()) {
      $("btnResume").hidden = false;
      $("btnResume").className = "btn-go ready";
      $("btnResume").textContent = "▶ 继续直播 · 第 " + store.live.idx + " 档";
      $("btnGo").hidden = false;
      $("btnGo").className = "btn-ghost";
      $("btnGo").textContent = "↻ 新开一场（覆盖存档）";
    } else {
      $("btnResume").hidden = true;
      $("btnGo").hidden = false;
      $("btnGo").className = "btn-go ready";
      $("btnGo").textContent = nightCleared()
        ? "▶ 自由开 播"
        : "▶ 开播 · 第 " + nightNow().i + " 夜";
    }
    updateAud();
  }

  /* ---------- 待机频谱：首页顶部装饰波形（纯视觉，不接实时电平） ---------- */
  var specBuilt = false;
  var SPEC_BARS = 32;          // 频谱条根数：渲染循环与高度采样共用这一处计数
  function buildSpectro() {
    if (specBuilt) return;
    var box = $("specBars");
    if (!box) return;
    specBuilt = true;
    var n = SPEC_BARS, html = "";
    for (var i = 0; i < n; i++) {
      var c = 1 - Math.abs(i - (n - 1) / 2) / ((n - 1) / 2);    // 钟形包络：中间高、两头低
      var w1 = Math.abs(Math.sin(i * 0.72 + 1.1));
      var w2 = Math.abs(Math.sin(i * 1.93 + 0.45));
      var h = 10 + Math.round((16 + 66 * c) * (0.32 + 0.68 * w1) * (0.55 + 0.45 * w2));
      if (h > 96) h = 96;
      html += '<i style="--h:' + h + ';animation-delay:-' + (i % 9) * 0.42 + 's"></i>';
    }
    box.innerHTML = html;
    // 刻度线与频谱同源：n 段 → n+1 条格线，每 8 条一根长刻度
    var sc = $("specScale");
    if (sc) {
      var ticks = "";
      for (var t = 0; t <= n; t++) ticks += '<b class="' + (t % 8 === 0 ? "maj" : "") + '"></b>';
      sc.innerHTML = ticks;
    }
  }

  /* ---------- 调频旋钮 ---------- */
  function renderFreq() {
    var box = $("freqRow");
    if (!box) return;
    box.innerHTML = "";
    FREQS.forEach(function (q, i) {
      var b = document.createElement("button");
      b.className = "freq-btn" + (i === (store.freq | 0) ? " on" : "");
      b.style.setProperty("--turn", (-120 + i * 60) + "deg");   // 5 档均分 -120°~120°
      b.innerHTML = "<b>" + q.f + "</b><span>" + q.tag + "</span>";
      b.onclick = function () {
        if (LIVE.on) { toast("直播中锁频——下播后再调旋钮"); return; }
        if ((store.freq | 0) === i) return;
        store.freq = i; save(); SFX.tick();
        renderFreq(); refreshHome();
      };
      box.appendChild(b);
    });
    $("tuneNow").textContent = FQ().f + " · " + FQ().hint;
  }

  /* ---------- 设备间 ---------- */
  function renderGear() {
    var box = $("gearList");
    if (!box) return;
    box.innerHTML = "";
    GEAR.forEach(function (g) {
      var lv = gearLv(g.k);
      var maxed = lv >= 3;
      var cost = maxed ? 0 : g.cost[lv];
      var row = document.createElement("div");
      row.className = "gear-row";
      row.innerHTML = '<span class="gear-ico">' + g.ico + "</span>" +
        '<div class="gear-main"><div class="gear-n">' + g.n + "<em>Lv." + lv + "/3</em></div>" +
        '<div class="gear-d">' + g.d + "</div></div>";
      var btn = document.createElement("button");
      btn.className = "gear-buy" + (maxed ? " max" : "");
      btn.textContent = maxed ? "满级" : "💰 " + cost;
      btn.disabled = maxed || store.sponsor < cost;
      btn.onclick = function () {
        if (maxed || store.sponsor < cost) return;
        store.sponsor -= cost;
        store.upg[g.k] = lv + 1;
        save(); SFX.ach(); toast("🔧 " + g.n + " 升到 Lv." + (lv + 1));
        renderGear(); renderSignal(); refreshHome(); checkAch();
      };
      row.appendChild(btn);
      box.appendChild(row);
    });
    $("sponsorNow").textContent = "赞助金 " + store.sponsor + " 💰";
  }

  /* ---------- 点播单：错题回流，自己挑着清 ---------- */
  function renderQueueSheet() {
    var body = $("qBody");
    if (!body) return;
    $("qHit").textContent = store.queue.length + " / " + queueCap() + " · 点一条立刻插播";
    if (!store.queue.length) {
      body.innerHTML = '<div style="color:var(--faint);font-size:12.5px;line-height:1.9;text-align:center;padding:26px 10px">' +
        "单子是空的。<br>答错的句子会排到这里，点一条就能马上重听、重答。</div>";
      return;
    }
    body.innerHTML = "";
    store.queue.forEach(function (it, i) {
      var err = it.err || 1;
      var hard = err >= 2;
      var tag = hard ? "错 " + err + " 次" : (it.stage >= 1 ? "待复验" : "待清");
      var d = document.createElement("div");
      d.className = "req-item";
      d.setAttribute("role", "button");
      d.setAttribute("tabindex", "0");
      d.innerHTML = '<div class="rq-t">' + esc(it.stem) +
        (it.m ? '<div class="rq-m">' + esc(it.m) + "</div>" : "") + "</div>" +
        '<span class="rq-go">▶ 播这条</span>' +
        '<span class="rq-k' + (hard ? " hard" : "") + '">' + tag + "</span>";
      d.onclick = function () { startQueueItem(i); };
      d.onkeydown = function (ev) {
        if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); startQueueItem(i); }
      };
      var x = document.createElement("button");
      x.type = "button";
      x.className = "rq-x"; x.textContent = "×"; x.title = "放弃这条点播";
      x.onclick = function (ev) {
        if (ev && ev.stopPropagation) ev.stopPropagation();
        store.queue.splice(i, 1); save(); renderQueueSheet(); refreshHome();
        toast("📮 放掉一条点播");
      };
      d.appendChild(x);
      body.appendChild(d);
    });
  }

  /* 从点播单主动挑一条：开播中就插播，没开播就先开播再播这一条 */
  function startQueueItem(i) {
    if (i < 0 || i >= store.queue.length) return;
    var it = store.queue.splice(i, 1)[0];
    store.queue.unshift(it);
    save();
    var sheet = $("qSheet"); if (sheet) sheet.classList.remove("on");
    if (LIVE.on) {
      if (brkTimerId) { clearTimeout(brkTimerId); brkTimerId = null; }
      stopSpeak();
      LIVE.replay = null;
      curtain("📮 听众点播", "导播把你点的那一条抽出来了——先听原文，再作答。", 1500, function () {
        if (LIVE.on) showRequest();
      });
    } else {
      pendingReqOnce = true;          // startSession 会重建 LIVE，先挂到模块级，nextShow 里再取
      startSession();
      LIVE.pendingReq = true;
    }
  }

  /* =============================================================
     会话：一期 = 三档随机顺序连播
     ============================================================= */
  var LIVE = freshLive();
  var pendingReqOnce = false;    // 点播单里主动挑的一条：跨过一次 startSession 的重置也要记住
  function freshLive() {
    return { on: false, idx: 0, type: null, signal: 5, right: 0, asked: 0,
             delta: 0, misses: [], replay: null, seq: [],
             epoch: 0, doneEpoch: -1,           // 档位编号：挡住迟到的异步回调
             heat: 0, breakPending: false,      // 热度与待播的突发插播
             justReq: false,                    // 刚播完点播，下一次别又插
             daily: null, forced: null,         // 每日挑战：{date,shows,i} / 强制节目内容
             special: null,                     // 深夜特辑：{id,act,right,branch}
             night: null,                       // 夜班生涯：{i, cnt, max}
             planIdx: 0, planMul: 1,            // 节目编排：当前槽位 / 本档收益倍率
             shield: false,                     // "回应听众"：本档免扣一次
             castUsed: false,                   // 老张：本夜是否已用掉免费挡灾
             adDone: false,                     // 广告口播：本夜是否已经插过一次
             pendingReq: false,                 // 点播单里主动挑的一条：开播后先播它
             reqCleared: 0,                     // 这一档里清掉了几条点播（收尾卡报数用）
             combo: 0,                          // 黄金连击：跨档累计的连续答对
             cur: null, curKey: null,           // 本档具体内容与来源池，续播回原位用
             shields: [] };                     // 本档的护身符来源（"cast" / "plan"），每个顶一次
  }
  var HEAT_MAX = 5;

  /* 天气条 */
  /* ---------- 天气粒子层：canvas 覆盖全屏，按今夜天气切换 ---------- */
  var wxLayer = null, wxG = null, wxP = [], wxRaf = 0, wxMode = "", wxLast = 0;
  var wxReduce = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  function wxSize() {
    wxLayer = $("wxLayer");
    if (!wxLayer || !wxLayer.getContext) return;
    wxG = wxLayer.getContext("2d");
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    wxLayer.width = Math.round(window.innerWidth * dpr);
    wxLayer.height = Math.round(window.innerHeight * dpr);
    wxLayer.style.width = window.innerWidth + "px";
    wxLayer.style.height = window.innerHeight + "px";
    wxG.setTransform(dpr, 0, 0, dpr, 0, 0);
    wxSeed();
  }
  function wxSeed() {
    var W = window.innerWidth, H = window.innerHeight;
    wxP = [];
    if (wxMode === "rain") {
      var n = Math.min(120, Math.round(W / 11) + 24);          // 粒子数按屏宽自适应
      for (var i = 0; i < n; i++) {
        wxP.push({ x: Math.random() * W, y: Math.random() * H,
          len: 10 + Math.random() * 16, sp: 26 + Math.random() * 34 });
      }
    } else if (wxMode === "fog") {
      for (var j = 0; j < 7; j++) {
        wxP.push({ x: Math.random() * W, y: H * (0.28 + Math.random() * 0.6),
          r: 90 + Math.random() * 140, vx: (Math.random() - 0.5) * 14, ph: Math.random() * 6.28 });
      }
    } else if (wxMode === "star" || wxMode === "candle") {
      var m = wxMode === "star" ? Math.min(52, Math.round(W / 17)) : 12;
      for (var k = 0; k < m; k++) {
        wxP.push({ x: Math.random() * W, y: Math.random() * H * 0.74,
          r: wxMode === "star" ? 0.8 + Math.random() * 1.4 : 1.6 + Math.random() * 2.6,
          ph: Math.random() * 6.28, sp: 0.6 + Math.random() * 1.3 });
      }
    }
  }
  function wxFrame(now) {
    if (!wxG) { wxRaf = 0; return; }
    var dt = Math.min(0.05, (now - (wxLast || now)) / 1000);
    wxLast = now;
    var W = window.innerWidth, H = window.innerHeight;
    wxG.clearRect(0, 0, W, H);
    if (wxMode === "rain") {
      wxG.strokeStyle = "rgba(150,185,225,.42)";
      wxG.lineWidth = 1;
      wxG.beginPath();                                          // 所有雨丝合成一条路径，一次 stroke
      for (var i = 0; i < wxP.length; i++) {
        var p = wxP[i];
        p.y += p.sp * dt; p.x += p.sp * dt * 0.22;
        if (p.y > H + p.len) { p.y = -p.len; p.x = Math.random() * W; }
        wxG.moveTo(p.x, p.y); wxG.lineTo(p.x + 2, p.y + p.len);
      }
      wxG.stroke();
    } else if (wxMode === "fog") {
      for (var j = 0; j < wxP.length; j++) {
        var f = wxP[j];
        f.x += f.vx * dt;
        if (f.x < -f.r) f.x = W + f.r; else if (f.x > W + f.r) f.x = -f.r;
        var g = wxG.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r);
        g.addColorStop(0, "rgba(150,170,200,.055)");
        g.addColorStop(1, "rgba(150,170,200,0)");
        wxG.fillStyle = g;
        wxG.beginPath(); wxG.arc(f.x, f.y, f.r, 0, 6.2832); wxG.fill();
      }
    } else if (wxMode === "star" || wxMode === "candle") {
      for (var k2 = 0; k2 < wxP.length; k2++) {
        var s = wxP[k2];
        var a = 0.32 + 0.32 * Math.sin((now / 1000) * s.sp + s.ph);
        wxG.fillStyle = wxMode === "star"
          ? "rgba(210,225,255," + a.toFixed(3) + ")"
          : "rgba(255,196,120," + (a * 1.5 > 1 ? 1 : a * 1.5).toFixed(3) + ")";
        wxG.beginPath(); wxG.arc(s.x, s.y, s.r, 0, 6.2832); wxG.fill();
      }
    }
    if (document.hidden) { wxRaf = 0; return; }   // 后台不排帧，回前台由 visibilitychange 续上
    wxRaf = requestAnimationFrame(wxFrame);
  }
  function setWxLayer(kind) {
    wxMode = kind || "";
    if (!wxLayer) wxSize();
    if (wxRaf) { cancelAnimationFrame(wxRaf); wxRaf = 0; }
    if (wxG) wxG.clearRect(0, 0, window.innerWidth, window.innerHeight);
    wxP = [];
    if (!wxMode || wxReduce) return;                            // 尊重「减少动态效果」：只留静态底
    wxSeed();
    wxLast = 0;
    wxRaf = requestAnimationFrame(wxFrame);
  }
  wxSize();
  window.addEventListener("resize", function () { wxSize(); if (wxMode && !wxReduce) setWxLayer(wxMode); });
  // 回到前台时把粒子续上（后台帧循环已自行停下）
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) return;
    if (wxMode && !wxReduce && !wxRaf) { wxLast = 0; wxRaf = requestAnimationFrame(wxFrame); }
  });

  function renderWeather() {
    var w = WX();
    $("wxIco").textContent = w.ico;
    $("wxName").textContent = w.n;
    $("wxDesc").textContent = w.d;
    $("wxBar").className = "wxbar " + (w.cls || "");
    // 首页那扇窗 + 直播间那条窗带一起跟着当晚天气换：晴 / 雨 / 雾 / 停电 / 静默
    var wxBooth = (store.wx === "rain" || store.wx === "storm") ? "rain"
      : store.wx === "fog" ? "fog"
      : store.wx === "black" ? "black"
      : store.wx === "hush" ? "hush" : "clear";
    $("boothHome").setAttribute("data-wx", wxBooth);
    $("boothLive").setAttribute("data-wx", wxBooth);
    $("mastKicker").textContent = "MIDNIGHT FM · " + FQ().f;
    // 场景图：雨/暴风雨 → 雨夜，停电/浓雾 → 停电夜，其余 → 晴夜直播间
    var scene = (store.wx === "rain" || store.wx === "storm") ? "rain"
              : (store.wx === "black" || store.wx === "fog") ? "dark" : "clear";
    $("s-live").style.setProperty("--scene", "url(img/scene-" + scene + ".jpg)");
    // 粒子层跟着天气走：雨/台风→雨丝，雾→雾团，停电→烛光，其他→星点，静默夜不画
    setWxLayer(store.wx === "rain" || store.wx === "storm" ? "rain"
      : store.wx === "fog" ? "fog"
      : store.wx === "black" ? "candle"
      : store.wx === "hush" ? ""
      : "star");
  }

  /* 夜班日志 */
  function renderNight() {
    var dots = $("nightDots");
    if (dots) {
      dots.innerHTML = "";
      NIGHTS.forEach(function (nn, i) {
        var d = document.createElement("span");
        var done = store.night.done.indexOf(nn.i) >= 0;
        d.className = "nd" + (done ? " done" : "") + (!done && nn.i === store.night.cur ? " cur" : "");
        d.title = nn.title;
        dots.appendChild(d);
      });
    }
    // 便签上的三处：任务正文 / 进度条 / 天气与进度文案
    var body = $("noteBody"), bar = $("noteBar"), foot = $("noteWx");
    if (nightCleared()) {
      $("nightNow").textContent = "七夜 · 已完成";
      if (body) body.innerHTML = "<b>七夜撑完了，这家电台归你了。</b>";
      if (bar) bar.style.width = "100%";
      if (foot) foot.textContent = "继续自由播出，或者去播特辑";
      return;
    }
    var n = nightNow();
    var g = n.goal;
    var p = nightGoalProgress();
    $("nightNow").textContent = "第 " + n.i + " / 7 夜";
    if (body) body.innerHTML = "<b>" + esc(n.title) + "</b><br>今晚目标：" + esc(g.txt);
    var v = goalValue();
    if (bar) {
      var pct = (g.n && v != null) ? Math.max(2, Math.min(100, Math.round(100 * v / g.n))) : 0;
      bar.style.width = pct + "%";
    }
    if (foot) foot.textContent = p ? "进度 · " + p : "天气 · " + WX().n;
  }
  function goalBar() {
    if (!LIVE.night) return "";
    var g = nightNow().goal;
    var v = goalValue();
    if (!g.n || v == null) return "";
    var pct = Math.max(0, Math.min(100, Math.round(100 * v / g.n)));
    return '<span class="goal-bar"><i style="width:' + pct + '%"></i></span>';
  }
  // 目标当前值：跟 nightGoalProgress 用同一套口径，避免两处对不上
  function goalValue() {
    if (!LIVE.night) return null;
    var g = nightNow().goal, c = LIVE.night.cnt;
    if (g.k === "listen") return c.listen;
    if (g.k === "shows") return c.shows;
    if (g.k === "req") return c.req;
    if (g.k === "perfect") return c.perfect;
    if (g.k === "streak") return c.streak;
    if (g.k === "sponsor") return store.sponsor;
    if (g.k === "highfreq") return c.high;
    return null;
  }
  function nightGoalProgress() {
    if (!LIVE.night) return "";
    var g = nightNow().goal, c = LIVE.night.cnt;
    if (g.k === "listen") return "已涨 " + c.listen + " / " + g.n;
    if (g.k === "shows") return "已播 " + c.shows + " / " + g.n + " 档";
    if (g.k === "req") return "已清 " + c.req + " / " + g.n + " 条";
    if (g.k === "perfect") return "零失误档数 " + c.perfect + " / " + g.n;
    if (g.k === "streak") return "连续 " + c.streak + " / " + g.n + " 档";
    if (g.k === "sponsor") return "赞助金 " + store.sponsor + " / " + g.n;
    if (g.k === "highfreq") return "已在高频播完 " + c.high + " / " + g.n + " 档";
    return "";
  }

  /* 搭档 */
  function renderCast() {
    var box = $("castRow");
    if (!box) return;
    box.innerHTML = "";
    CASTS.forEach(function (c) {
      var b = document.createElement("button");
      b.className = "cast-card" + (store.cast.k === c.k ? " on" : "");
      b.innerHTML = '<span class="cc-i">' + c.ico + "</span>" +
        '<span class="cc-n">' + c.n + "</span>" +
        '<span class="cc-r">' + c.role + "</span>";
      b.title = c.d + " · " + c.perkTxt;
      b.onclick = function () {
        if (LIVE.on) { toast("直播中不能换搭档"); return; }
        store.cast.k = c.k; save(); SFX.tick();
        renderCast(); refreshHome();
        castSay(c.k === "none" ? "你决定一个人播。安静，但也没有人递纸条了。" : c.d);
      };
      box.appendChild(b);
    });
    var lv = bondLv();
    $("castBond").textContent = store.cast.k === "none" ? "无搭档"
      : "默契 " + store.cast.bond + " · Lv." + lv + (lv > 0 ? "（听众收益 +" + (lv * 3) + "%）" : "（每 8 档升 1 级）");
    $("castLine").innerHTML = store.cast.k === "none"
      ? "选谁都能开，也可以一个人播。"
      : "<b>" + CAST().n + "：</b>" + esc(castLineNow());
  }
  function castLineNow() {
    var c = CAST(), lv = bondLv();
    if (c.k === "laozhang") return lv >= 2 ? "放心播，塔我盯着呢。掉一格我上去拧。" : "机器有点老，出事我来挡。";
    if (c.k === "xiaoman") return lv >= 2 ? "你听岔的时候别慌，这一下我来扛，你重听一遍。" : "答错第一次不算你的，算我的。";
    if (c.k === "adou") return lv >= 2 ? "今晚气氛我给你炒到顶，你只管说！" : "开播前我先热热场子。";
    return "";
  }
  function castSay(txt) {
    var el = $("castLine");
    if (!el) return;
    el.innerHTML = "<b>" + CAST().n + "：</b>" + esc(txt);
  }

  function curtain(title, sub, ms, done) {
    $("curtainTitle").textContent = title;
    $("curtainSub").textContent = sub || "";
    $("curtain").classList.add("on");
    var bar = $("curtain").querySelector(".c-bar i");
    bar.style.animation = "none"; void bar.offsetWidth; bar.style.animation = "";
    setTimeout(function () { $("curtain").classList.remove("on"); done && done(); }, ms);
  }

  function startSession(daily, night, taste) {
    if (LIVE.on) return;
    ac(); SFX.onair();
    touchStreak();
    LIVE = freshLive();
    LIVE.on = true;
    if (taste) LIVE.taste = true;      // 试听档：开场第一句就不该把「重听」换成「快进」
    if (daily) LIVE.daily = daily;
    else if (!night) {                       // 自由播出：每次随机一种天气
      store.wx = pick(["clear", "rain", "fog", "hush", "black", "storm"]);
      save();
    }
    store.stats.wxSeen[store.wx] = 1;
    save();
    if (night) {
      LIVE.night = { i: night.i, max: night.max, reqBase: store.stats.requests,
                     cnt: { shows: 0, listen: 0, req: 0, perfect: 0, streak: 0, high: 0 } };
      LIVE.castUsed = false;
    }
    LIVE.signal = sigMax();
    store.live = null; save();
    setOnAir(true);
    $("btnStop").hidden = false;
    $("btnGo").hidden = true;
    $("btnResume").hidden = true;
    show("s-live");
    renderSignal(); renderHeat();
    if (night) {
      curtain(night.title, "目标：" + night.goal.txt, 2600, function () {
        if (LIVE.on) nextShow(true);
      });
    } else {
      nextShow(true);
    }
  }

  /* 开始当前这一夜：先抛剧情，点了「开始播音」才真开播 */
  function startNight() {
    if (LIVE.on) return;
    if (nightCleared()) { startSession(); return; }
    var n = nightNow();
    store.wx = n.wx; save();
    showStory(n);
  }

  function showStory(n) {
    var segs = (STORY_ACTS[n.i] || [n.open]);
    var at = 0;
    $("storyTitle").textContent = "夜班日志 · 第 " + n.i + " 夜";
    $("storyHit").textContent = "目标：" + n.goal.txt;
    function paint() {
      var last = at >= segs.length - 1;
      var html = '<div class="story-k">NIGHT ' + n.i + " / 7 · " + WX().ico + " " + WX().n + "</div>" +
        '<div class="story-t">' + esc(n.title) + "</div>";
      for (var i = 0; i <= at && i < segs.length; i++) {
        html += '<div class="story-p">' + esc(segs[i]) + "</div>";
      }
      if (last) {
        html += '<div class="story-box"><b>今晚的目标</b><span>' + esc(n.goal.txt) +
          "　·　撑过这一夜，会解锁：" + esc(n.unlock) + "</span></div>";
      }
      $("storyBody").innerHTML = html;
      $("storyBody").scrollTop = $("storyBody").scrollHeight;
      $("storyGo").textContent = last ? "▶ 开始播音" : "继续 ▸";
      $("storySkip").hidden = last;
    }
    function goLive() {
      $("storySheet").classList.remove("on");
      startSession(null, { i: n.i, max: n.i === 7 ? 4 : 5, goal: n.goal, title: n.title });
    }
    $("storyGo").onclick = function () {
      if (at < segs.length - 1) { at++; paint(); return; }
      goLive();
    };
    $("storySkip").onclick = goLive;
    paint();
    $("storySheet").classList.add("on");
  }

  /* 夜班日志回顾 */
  function openNightLog() {
    $("storyTitle").textContent = "夜班日志 · 全部剧情";
    $("storyHit").textContent = store.night.done.length + " / 7 夜已过";
    var html = '<div class="story-log">';
    NIGHTS.forEach(function (n) {
      var done = store.night.done.indexOf(n.i) >= 0;
      var lock = !done && n.i > store.night.cur;
      html += '<div class="sl-item' + (lock ? " lock" : "") + '">' +
        (done ? '<span class="sl-ok">已过</span>' : "") +
        '<div class="sl-n">NIGHT ' + n.i + "</div>" +
        '<div class="sl-t">' + esc(lock ? "？？？" : n.title) + "</div>" +
        '<div class="sl-d">' + esc(lock ? "还没到这一夜。" : n.open.split("\n")[0]) +
        (done ? "<br><br>解锁：" + esc(n.unlock) : "") + "</div></div>";
    });
    html += "</div>";
    $("storyBody").innerHTML = html;
    $("storyGo").hidden = true;
    $("storySkip").hidden = true;                 // 回顾态不需要「跳过剧情」，防止残留按钮误开播
    $("storySheet").classList.add("on");
  }

  /* 每夜通关后的一段剧情 */
  var NIGHT_CLOSE = {
    1: "天快亮的时候，最后一位听众挂了电话。你在本子上写下第一行字：第一夜，撑住了。\n" +
       "天亮前台里给了你一个小小的宣传位——外面开始有人知道 88.7 了。",
    2: "雨停的时候热线终于安静下来。你翻了翻记录，今晚接了十九通电话，比过去一周加起来都多。\n" +
       "窗玻璃上全是水痕，你的倒影在上面看着自己，像在看另一个人。",
    3: "那本子上的句子，你一条一条过了一遍。有些还是听不清，但至少你知道自己错在哪了。\n" +
       "凌晨三点，第一通电话终于响了。你伸手去接，手有点抖。",
    4: "雾散了，指针终于稳住。你在频率刻度上做了个记号——那个位置，以后就是你的了。\n" +
       "楼下的早餐铺开始冒烟，你才想起来自己一晚上没吃东西。",
    5: "唱片公司的人留了张名片，压在键盘下面。上面只有一行字：\n「下周三，我们签联播。」\n" +
       "你把名片翻过来又看了一遍，确认不是自己眼花了。",
    6: "账本终于翻到了黑字那一页。房东下午又来了，这次带了一袋橘子。\n" +
       "他把橘子放在控制台上，看了看天花板，说：这楼再漏雨，我修。",
    7: "台风在凌晨四点走了。城市的灯一盏一盏亮起来，像有人在远处替你鼓掌。\n" +
       "控制台上那张纸条背面还有一行小字，你之前一直没看见——\n「七夜之后，别再一个人播了。」"
  };

  /* 每档播完推进生涯目标 */
  function nightTick() {
    if (!LIVE.night) return;
    var c = LIVE.night.cnt;
    c.shows++;
    var missNow = LIVE.misses.length - (LIVE.night.missMark || 0);
    if (missNow === 0) { c.perfect++; c.streak++; } else { c.streak = 0; }
    if ((store.freq | 0) >= 2) c.high++;
    c.req = store.stats.requests - (LIVE.night.reqBase || 0);
    saveLive();
  }
  function nightGoalMet() {
    if (!LIVE.night) return false;
    var g = nightNow().goal, c = LIVE.night.cnt;
    if (g.k === "shows") return c.shows >= g.n;
    if (g.k === "listen") return c.listen >= g.n;
    if (g.k === "req") return c.req >= g.n;
    if (g.k === "perfect") return c.perfect >= g.n;
    if (g.k === "streak") return c.streak >= g.n;
    if (g.k === "sponsor") return store.sponsor >= g.n;
    if (g.k === "highfreq") return c.high >= g.n;
    return false;
  }

  function finishNight(ok) {
    var n = nightNow();
    var right = LIVE.right, asked = LIVE.asked;
    var acc = asked ? Math.round(right / asked * 100) : 0;
    LIVE.on = false;
    store.live = null;
    store.plays++;
    stopSpeak();
    setOnAir(false);
    $("btnStop").hidden = true;
    if (acc > store.best) store.best = acc;
    var acts = $("ovActs");
    acts.innerHTML = "";

    if (ok) {
      store.night.done.push(n.i);
      store.night.log.push({ i: n.i, right: right, asked: asked });
      if (n.i === 1) store.listeners += 20;
      store.night.cur = n.i + 1;
      save(); SFX.ach();
      $("ovGrade").textContent = "第" + n.i + "夜";
      $("ovGrade").className = "grade S";
      $("ovTitle").textContent = "这一夜撑过去了";
      $("ovSub").innerHTML = esc(NIGHT_CLOSE[n.i] || "") +
        '<br><br><span style="color:var(--am)">解锁：' + esc(n.unlock) + "</span>" +
        (n.i === 1 ? '<br><span style="color:var(--ok)">听众 +20（台里的宣传位）</span>' : "");
      $("ovStats").innerHTML =
        "<div><b>" + right + "/" + asked + "</b>答对</div>" +
        "<div><b>" + acc + "%</b>正确率</div>" +
        "<div><b>" + LIVE.night.cnt.shows + "</b>播过档数</div>" +
        "<div><b>" + store.listeners + "</b>当前听众</div>";
      renderMisses();
      if (n.i >= 7) {
        [
          { label: "看看结局", cls: "main", fn: function () { closeOv(); openNightLog(); goHome(); } },
          { label: "自由播出", cls: "ghost", fn: function () { closeOv(); goHome(); } }
        ].forEach(addOvBtn(acts));
      } else {
        [
          { label: "下一夜 →", cls: "main", fn: function () { closeOv(); goHome(); startNight(); } },
          { label: "回控制台", cls: "ghost", fn: function () { closeOv(); goHome(); } }
        ].forEach(addOvBtn(acts));
      }
    } else {
      save();
      $("ovGrade").textContent = "夜";
      $("ovGrade").className = "grade C";
      $("ovTitle").textContent = "这一夜没撑住";
      $("ovSub").innerHTML = "信号断了，节目停在第 " + LIVE.idx + " 档。<br>" +
        "没关系——这一夜的进度不作数，天亮前再试一次就好。";
      $("ovStats").innerHTML =
        "<div><b>" + right + "/" + asked + "</b>答对</div>" +
        "<div><b>" + acc + "%</b>正确率</div>" +
        "<div><b>" + LIVE.night.cnt.shows + "</b>播到第几档</div>" +
        "<div><b>" + store.listeners + "</b>当前听众</div>";
      renderMisses();
      [
        { label: "再来一次", cls: "main", fn: function () { closeOv(); goHome(); startNight(); } },
        { label: "回控制台", cls: "ghost", fn: function () { closeOv(); goHome(); } }
      ].forEach(addOvBtn(acts));
    }
    $("overlay").classList.add("is-open");
    checkAch(); refreshHome();
  }

  function addOvBtn(acts) {
    return function (a) {
      var btn = document.createElement("button");
      btn.className = "ov-btn " + a.cls;
      btn.textContent = a.label;
      btn.onclick = a.fn;
      acts.appendChild(btn);
    };
  }

  function resumeSession() {
    var L = store.live;
    if (!L) { startSession(); return; }
    ac(); SFX.onair();
    LIVE = freshLive();
    LIVE.on = true;
    LIVE.idx = L.idx || 1;
    LIVE.type = L.type || "call";
    LIVE.signal = Math.min(sigMax(), typeof L.signal === "number" ? L.signal : sigMax());
    LIVE.right = L.right || 0;
    LIVE.asked = L.asked || 0;
    LIVE.delta = L.delta || 0;
    LIVE.misses = L.misses || [];
    LIVE.seq = (L.seq || []).slice();
    LIVE.heat = L.heat || 0;
    LIVE.breakPending = !!L.breakPending;
    LIVE.daily = L.daily || null;
    LIVE.night = L.night || null;
    LIVE.planIdx = L.planIdx || 0;
    LIVE.planMul = L.planMul || 1;
    LIVE.castUsed = !!L.castUsed;                 // 老张每夜只挡一次，续播不重置
    LIVE.adDone = !!L.adDone;                     // 广告每夜一次，续播不重插
    LIVE.shield = !!L.shield;                     // 编排「回应听众」护身符随档恢复
    LIVE.combo = L.combo || 0;                    // 黄金连击跨档保留
    renderCombo();
    // 每日挑战：续播必须沿用当天固定题目，不能变随机
    if (LIVE.daily && LIVE.daily.shows && LIVE.daily.shows[LIVE.daily.i]) {
      LIVE.forced = LIVE.daily.shows[LIVE.daily.i].item;
    }
    // 自由播出：把下播时那一档的原内容接回来，续播不换题
    if (!LIVE.daily && L.cur && L.curKey) {
      LIVE.forced = L.cur;
      LIVE.cur = L.cur; LIVE.curKey = L.curKey;
    }
    // 存档里错题只留最近 40 条，对齐 missMark，避免「零失误」误判
    if (LIVE.night && (LIVE.night.missMark || 0) > LIVE.misses.length) LIVE.night.missMark = LIVE.misses.length;
    touchStreak();                                // 续播也算今天开播过
    setOnAir(true);
    $("btnStop").hidden = false;
    $("btnGo").hidden = true;
    $("btnResume").hidden = true;
    show("s-live");
    renderSignal(); renderHeat();
    curtain("回到直播间 · 第 " + LIVE.idx + " 档", "上一档从头再播一遍，信号还剩 " + LIVE.signal + " 格。", 2000, function () {
      if (LIVE.on) enterShow(LIVE.type);
    });
  }

  function pauseSession() {
    if (!LIVE.on) return;
    if (LIVE.special) { store.live = null; save(); }   // 特辑不存档，中途离开就从头再来
    else saveLive();
    LIVE.on = false;
    $("curtain").classList.remove("on");
    if (brkTimerId) { clearTimeout(brkTimerId); brkTimerId = null; }
    stopSpeak();
    LIVE.replay = null;
    setOnAir(false);
    $("btnStop").hidden = true;
    refreshHome();
    show("s-home");
  }

  function saveLive() {
    if (!LIVE.on) return;
    store.live = {
      idx: LIVE.idx, type: LIVE.type, signal: LIVE.signal,
      right: LIVE.right, asked: LIVE.asked, delta: LIVE.delta,
      misses: LIVE.misses.slice(-40), seq: LIVE.seq.slice(),
      heat: LIVE.heat, breakPending: !!LIVE.breakPending,
      night: LIVE.night ? JSON.parse(JSON.stringify(LIVE.night)) : null,
      planIdx: LIVE.planIdx, planMul: LIVE.planMul,
      castUsed: !!LIVE.castUsed, shield: !!LIVE.shield, combo: LIVE.combo || 0,
      adDone: !!LIVE.adDone,
      // 这一档的具体内容（同一条快讯/同一通电话），续播靠它回原位
      cur: LIVE.cur || null, curKey: LIVE.curKey || null,
      daily: LIVE.daily ? { date: LIVE.daily.date, i: LIVE.daily.i, shows: LIVE.daily.shows } : null
    };
    save();
  }

  function renderSignal() {
    var box = $("sigBar");
    box.innerHTML = "";
    var low = LIVE.signal <= 2;
    var mx = sigMax();
    for (var i = 0; i < mx; i++) {
      var s = document.createElement("i");
      if (i < LIVE.signal) s.className = "lit" + (low ? " low" : "");
      box.appendChild(s);
    }
  }
  function gainSignal() {
    LIVE.signal = Math.min(sigMax(), LIVE.signal + 1);
    renderSignal();
  }
  // 返回 true 表示信号断了、节目结束
  function loseSignal(n) {
    // 试听档是三分钟样板间：答错不判死，信号保底一格，保证一定走到收尾卡
    if (LIVE.taste) {
      if (LIVE.signal > 1) { LIVE.signal -= 1; renderSignal(); }
      SFX.tick();
      toast("🎧 试听档不考核信号，接着听就好");
      saveLive();
      return false;
    }
    // 搭档小满 / 编排「回应听众」：本档第一次掉信号由她扛下来
    if (LIVE.shields && LIVE.shields.length) {
      var shieldSrc = LIVE.shields.shift();
      SFX.tick();
      if (shieldSrc === "cast") { toast("🎬 小满：这一下算我的，你重听一遍"); castSay("别急，我替你按住了推子。"); }
      else toast("✉️ 回应听众：这一下没扣");
      renderShield();
      saveLive();
      return false;
    }
    var lv = gearLv("antenna");          // 定向天线：有概率咬住信号
    if (lv > 0 && Math.random() < [0, 0.25, 0.45, 0.65][Math.min(lv, 3)]) {
      SFX.tick();
      toast("📡 定向天线咬住了信号，没掉格");
      saveLive();
      return false;
    }
    LIVE.signal = Math.max(0, LIVE.signal - n);
    renderSignal();
    // 掉格时短促抖一下，像信号被打断；已经在抖就不重复触发
    var app = document.querySelector(".app");
    if (app && !wxReduce) {
      app.classList.remove("shake");
      void app.offsetWidth;
      app.classList.add("shake");
      setTimeout(function () { app.classList.remove("shake"); }, 400);
    }
    if (LIVE.signal <= 0) { gameOver(); return true; }
    saveLive();
    return false;
  }

  /* 热度：连续答对攒满 5 格 → 下一档结束插突发播报 */
  function renderHeat() {
    var box = $("heatBar");
    if (!box) return;
    box.innerHTML = "";
    box.classList.toggle("full", !!LIVE.breakPending);
    for (var i = 0; i < HEAT_MAX; i++) {
      var s = document.createElement("i");
      if (i < LIVE.heat || LIVE.breakPending) s.className = "lit";
      box.appendChild(s);
    }
  }
  // 返回 true 表示这一下把热度攒满了
  /* 护身符指示：本档还能免几次掉信号 */
  function renderShield() {
    var el = $("shieldChip");
    if (!el) return;
    var n = LIVE.shields ? LIVE.shields.length : 0;
    if (!n) { el.classList.remove("on"); el.innerHTML = ""; return; }
    el.classList.add("on");
    el.innerHTML = "🛡 护身符<b>×" + n + "</b>";
  }

  function addHeat(n) {
    if (LIVE.breakPending) return false;
    LIVE.heat = Math.min(HEAT_MAX, LIVE.heat + (n || 1));
    var full = LIVE.heat >= HEAT_MAX;
    if (full) { LIVE.breakPending = true; SFX.heat(); }
    renderHeat();
    return full;
  }
  function resetHeat() {
    // 答错必断连击；热度满格待播突发时热度保留，但连击照样清零
    breakCombo();
    if (LIVE.breakPending) return;
    LIVE.heat = 0;
    renderHeat();
  }
  /* 连击只由「判定」驱动（答对/答错），不跟加分事件走：赞助、设备、清点播都另算 */
  function sayStatus(txt) {
    var el = $("srStatus");
    if (el) el.textContent = txt;                 // role=status + polite：等读屏空闲时播报
  }
  function hitCombo() {
    LIVE.combo = (LIVE.combo || 0) + 1;
    renderCombo();
    danmu("good");
    sayStatus("回答正确" + (LIVE.combo >= 3 ? "，连击 " + LIVE.combo : ""));
  }
  function breakCombo() {
    if (LIVE.combo) { LIVE.combo = 0; renderCombo(); }   // 没连击时不用重绘
    danmu("bad");
    sayStatus("这题答错了");
  }
  /* 黄金连击：跨档累计的连续答对，5 / 10 / 15 连跳三档收益 */
  function comboMul(n) {
    if (n >= 15) return 1.6;
    if (n >= 10) return 1.35;
    if (n >= 5) return 1.15;
    return 1;
  }
  /* 听众弹幕：纯文本池，无语音、无额外资源 */
  var DM_GOOD = ["这句我也差点没听清", "主播这反应可以啊", "原来要这么理解", "这波稳", "听第二遍才反应过来",
                 "细节抓得准", "我记下了这个词", "深夜还有人陪着我听"];
  var DM_BAD = ["我也卡在这句了", "别急，再听一遍就好了", "这题确实绕", "换个角度想就通了",
                "我第一次也听岔了", "慢一点，听得清的"];
  function danmu(kind) {
    if (wxReduce || !LIVE.on || LIVE.inWarm) return;
    if ((LIVE.dmCount || 0) >= 4) return;              // 每档最多 4 条，别吵
    LIVE.dmCount = (LIVE.dmCount || 0) + 1;
    var pool = kind === "good" ? DM_GOOD : DM_BAD;
    var d = document.createElement("div");
    d.className = "danmu " + (kind === "good" ? "g" : "b");
    d.textContent = "👤 " + pool[Math.floor(Math.random() * pool.length)];
    d.style.top = (16 + Math.random() * 32) + "%";
    document.body.appendChild(d);
    // 兜底：DOM 里最多留 8 条，多了先删最老的，避免后台定时器被节流后节点堆积
    var olds = document.querySelectorAll(".danmu");
    if (olds.length > 8) { for (var i = 0; i < olds.length - 8; i++) olds[i].remove(); }
    setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 8800);
  }
  // 切到后台时立刻清掉飘着的弹幕，回来不残留；rAF 主循环由各模块自己按 hidden 停
  document.addEventListener("visibilitychange", function () {
    if (!document.hidden) return;
    document.querySelectorAll(".danmu").forEach(function (n) { n.remove(); });
  });

  function renderCombo() {
    var el = $("comboChip");
    if (!el) return;
    var n = LIVE.combo || 0;
    if (n < 3) { el.className = "combo-chip"; el.textContent = ""; return; }
    var mul = comboMul(n);
    el.className = "combo-chip on" + (mul > 1 ? " hot" : "");
    el.textContent = mul > 1
      ? "🔥 " + n + " 连 · 收益 +" + Math.round((mul - 1) * 100) + "%"
      : "🔥 " + n + " 连";
  }

  /* 内容去重：同一轮尽量不重样，用完了自动重置 */
  function pickFresh(arr, key) {
    store.seen = store.seen || {};
    var used = store.seen[key] || [];
    var pool = [];
    for (var i = 0; i < arr.length; i++) if (used.indexOf(i) < 0) pool.push(i);
    if (!pool.length) {
      used = [];
      for (var j = 0; j < arr.length; j++) pool.push(j);
    }
    var k = pool[Math.floor(Math.random() * pool.length)];
    used.push(k);
    store.seen[key] = used;
    // 记住这一档具体播的是哪条：续播要回到同一通电话/同一条快讯，而不是换一条
    LIVE.cur = arr[k]; LIVE.curKey = key;
    save();
    return arr[k];
  }

  function nextType() {
    var last = LIVE.seq.length ? LIVE.seq[LIVE.seq.length - 1] : null;
    // 声轨校对：不进天气推荐池，但自由播出里约五档轮一次
    if (last !== "proof" && Math.random() < 0.22) { LIVE.seq.push("proof"); return "proof"; }
    var src = WX().pool || SHOW_TYPES;
    var pool = src.filter(function (t) { return t !== last; });
    if (!pool.length) pool = SHOW_TYPES.filter(function (t) { return t !== last; });
    var t = pool[Math.floor(Math.random() * pool.length)];
    LIVE.seq.push(t);
    return t;
  }

  function nextShow(isFirst) {
    if (!LIVE.on) return;
    // 从点播单主动挑的一条：开播后第一档就播它，不占档位号
    if (LIVE.pendingReq || pendingReqOnce) {
      LIVE.pendingReq = false; pendingReqOnce = false;
      if (store.queue.length) {
        curtain("📮 听众点播", "你点的那一条，导播先放给你听。", 1500, function () {
          if (LIVE.on) showRequest();
        });
        return;
      }
    }
    // 听众点播插播：不占档位号，也不进节目统计
    if (LIVE.justReq) LIVE.justReq = false;
    else if (!isFirst && !LIVE.daily && store.queue.length && Math.random() < 0.5) {
      SFX.tick();
      curtain("📮 听众点播", "导播把点播单递过来了——上次那句，有人想再听一遍。", 1900, function () {
        if (LIVE.on) showRequest();
      });
      return;
    }
    // 广告口播：自由播出里偶尔插一段，每夜一次；不进 plan 也不进每日挑战
    if (!LIVE.daily && !LIVE.adDone && !isFirst && Math.random() < 0.16) {
      LIVE.adDone = true;
      curtain("📣 广告时间", "赞助商插了 15 秒——只听一遍，记住数字。", 1700, function () {
        if (LIVE.on) showAd();
      });
      return;
    }
    var type, dplan = null;
    LIVE.planMul = 1; LIVE.shield = false;
    if (LIVE.daily) {
      dplan = LIVE.daily.shows[LIVE.daily.i];
      type = dplan.type;
      LIVE.forced = dplan.item;          // 每日挑战：题目固定，不走随机去重
    } else if (LIVE.taste) {
      // 试听档固定播一通电话：编排顺序已经随机了，「快速试听」不能随机撞上来信或快讯
      type = "call";
    } else if (LIVE.planIdx < store.plan.length) {
      type = store.plan[LIVE.planIdx];
      var fx = planEffects(store.plan)[LIVE.planIdx];
      LIVE.planMul = fx.mul;
      LIVE.shield = fx.shield;
      if (fx.heat > 0) LIVE.heat = Math.min(HEAT_MAX, LIVE.heat + fx.heat);
      LIVE.planIdx++;
      if (fx.note) {
        setTimeout(function () { toast("🎚 " + fx.note); }, 600);
      }
    } else {
      type = nextType();
    }
    LIVE.type = type;
    LIVE.idx++;
    saveLive();
    var nm = META[type].name;
    var title = isFirst ? "ON AIR · " + nm : "第 " + LIVE.idx + " 档 · " + nm;
    if (LIVE.daily) title = (isFirst ? "今日挑战 · " : "挑战 " + (LIVE.daily.i + 1) + "/3 · ") + nm;
    curtain(title, META[type].dir, isFirst ? 2400 : 2100, function () {
      if (LIVE.on) enterShow(type);      // 转场途中下播就别再拉回直播屏
    });
  }

  function setDir(txt) {
    $("dirTxt").textContent = txt;
    var d = $("dirBar");
    d.classList.remove("flash"); void d.offsetWidth; d.classList.add("flash");
  }

  function enterShow(type) {
    LIVE.type = type;
    LIVE.replay = null;
    LIVE.epoch++;                   // 新一档，作废上一档所有迟到的回调
    brkSeq++;                       // 作废上一条突发插播的异步回调
    hideWCard();                    // 换档时收起词卡与取词态
    LIVE.dmCount = 0;               // 每档重新计数弹幕
    renderCombo();                  // 连击跨档保留，新档继续显示
    LIVE.startR = LIVE.right || 0;  // 本档起点，用于算出这一档的正确率
    LIVE.startA = LIVE.asked || 0;
    var hs = gearLv("headset");     // 监听耳机：开播自带热度
    if (hs > 0 && !LIVE.breakPending) LIVE.heat = Math.min(HEAT_MAX, LIVE.heat + hs);
    // 搭档小满 / 编排「回应听众」：各自给一张免掉信号的护身符，可以叠加
    LIVE.shields = [];
    if (LIVE.shield) LIVE.shields.push("plan");
    if (CAST().perk === "hint") LIVE.shields.push("cast");
    renderShield();
    if (CAST().perk === "heat" && !LIVE.breakPending) LIVE.heat = Math.min(HEAT_MAX, LIVE.heat + 1);
    if (CAST().perk !== "-" && Math.random() < 0.45) castSay(pick(CASTTALK[CAST().k] || ["开始了。"]));
    renderSignal(); renderHeat();
    $("lmCur").textContent = "第 " + LIVE.idx + " 档";
    $("lmName").textContent = "· " + META[type].name;
    // 稿面左上那块小便签：唯一留在正文区的暖色，写着这档的英文台标
    (function () {
      var sheet = $("paperSheet");
      if (!sheet) return;
      var clip = sheet.querySelector(".clip");
      if (!clip) {
        clip = document.createElement("span");
        clip.className = "clip";
        clip.setAttribute("aria-hidden", "true");
        sheet.appendChild(clip);
      }
      clip.textContent = META[type].tag;
      sheet.classList.add("has-clip");
    })();
    updateAud();
    setDir(META[type].dir);
    $("feedback").hidden = true; $("feedback").innerHTML = "";
    boothClearFlash();
    $("ctrRow").innerHTML = "";
    if (type === "call") showCall();
    else if (type === "news") showNews();
    else if (type === "proof") showProof();
    else showLetter();
    LIVE.forced = null;
    // 生涯：记下本档开始时的错题数，用来判断「零失误」
    if (LIVE.night) LIVE.night.missMark = LIVE.misses.length;
    // 搭档默契：一起播的档数
    if (store.cast.k !== "none") {
      store.cast.bond = (store.cast.bond || 0) + 1;
      if (store.cast.bond % 8 === 0) {
        SFX.ach();
        toast("🤝 和" + CAST().n + "的默契升到 Lv." + bondLv());
      }
      save();
    }
  }

  /* =============================================================
     听众点播：答错的题进点播单，之后会被听众点回来
     条目字段：err = 累计答错次数，stage = 复习阶段（0 初次 / ≥1 已回炉），tries = 播过几次
     ============================================================= */
  function normQueue() {
    store.queue = (store.queue || []).filter(function (it) {
      return it && it.stem && it.opts && it.opts.length >= 2;
    });
    store.queue.forEach(function (it) {
      if (typeof it.err !== "number") it.err = 1;      // 老存档没这字段：按错一次算
      if (typeof it.stage !== "number") it.stage = 0;
      if (typeof it.tries !== "number") it.tries = 0;
    });
  }
  // 淘汰：错两次以上的句子永不挤出；先扔「回过炉又只错过一次」的，再按入单先后从旧到新扔
  function trimQueue() {
    while (store.queue.length > queueCap()) {
      var worst = -1, worstScore = Infinity;
      for (var i = 0; i < store.queue.length; i++) {
        var q = store.queue[i];
        if (q.err >= 2) continue;
        var sc = (q.stage >= 1 ? 0 : 1000) + i;
        if (sc < worstScore) { worstScore = sc; worst = i; }
      }
      if (worst < 0) { store.queue.shift(); continue; }   // 全是硬骨头，只能丢最旧
      store.queue.splice(worst, 1);
    }
  }
  function pushRequest(it) {
    if (!it || !it.stem || !it.opts || it.opts.length < 2) return;
    var k = norm(it.key || it.stem);
    for (var i = 0; i < store.queue.length; i++) {
      if (norm(store.queue[i].key || store.queue[i].stem) === k) {   // 同一句只留一条，但记次数
        store.queue[i].err = (store.queue[i].err || 1) + 1;
        store.queue[i].m = it.m || store.queue[i].m;
        save();
        return;
      }
    }
    store.queue.push({
      stem: it.stem, key: it.key || it.stem, opts: it.opts.slice(0, 4), ok: it.ok,
      say: it.say || "", src: it.src || "",     // src = 这段听力材料的原文，点播时要能重听/查看
      voice: it.voice || "caller", m: it.m || "",
      err: 1, stage: 0, tries: 0
    });
    trimQueue();
    save();
  }

  /* ---------- 广告口播：播一遍 → 8 秒倒计时 → 抓数字 ---------- */
  var ADS = [
    { say: "Late Night Coffee, now fifteen dollars a bag, down from eighteen.", ask: "现在一袋多少钱？", ans: "15" },
    { say: "Our reading lamp is fifty dollars, and the spare bulb is thirteen.", ask: "台灯多少钱？", ans: "50" },
    { say: "This week only: buy one record, get the second at thirty percent off.", ask: "第二张打几折（百分比）？", ans: "30" },
    { say: "The midnight subscription is eighteen dollars a month, sixty a year.", ask: "包年多少钱？", ans: "60" },
    { say: "Two tickets for the late show, forty dollars total.", ask: "两张票一共多少钱？", ans: "40" },
    { say: "Call us at double five, double oh, six one.", ask: "号码开头两位是？", ans: "55" },
    { say: "Request line: triple zero, then eight, then two four.", ask: "最后两位是？", ans: "24" },
    { say: "Studio extension is seven one oh, two.", ask: "分机号是？", ans: "7102" },
    { say: "Order number: four eight six, nine double one.", ask: "订单号最后一位是？", ans: "1" },
    { say: "Text the word midnight to five five, oh eight, three.", ask: "oh 代表哪个数字？", ans: "0" },
    { say: "The broadcast starts at a quarter to twelve, not half past.", ask: "几点开播？", ans: "11:45" },
    { say: "Doors open at eighteen thirty, the show begins at nineteen.", ask: "演出几点开始？", ans: "19:00" },
    { say: "This offer runs from the third to the thirteenth of March.", ask: "活动结束于 3 月几号？", ans: "13" },
    { say: "We are open till two in the morning, seven nights a week.", ask: "开到凌晨几点？", ans: "2" },
    { say: "The train leaves at ten past eight, platform fourteen.", ask: "几号站台？", ans: "14" },
    { say: "The lamp fits bulbs up to forty watts, not sixty.", ask: "最大支持多少瓦？", ans: "40" },
    { say: "Free delivery over ninety dollars; under that it is six.", ask: "满多少免运费？", ans: "90" },
    { say: "Seats are limited to eighty people, and we have seventy left.", ask: "还剩多少张？", ans: "70" },
    { say: "The replay is fifteen minutes long, the interview eighteen.", ask: "采访多长（分钟）？", ans: "18" },
    { say: "Our studio moved to number eight, on the eighth floor.", ask: "搬到了几楼？", ans: "8" }
  ];
  var AD_POOL = ["15", "18", "50", "13", "30", "60", "40", "55", "24", "7102", "911", "0",
                 "11:45", "19:00", "2", "14", "90", "70", "80", "8", "12", "16", "45", "3"];
  function adOpts(ans) {
    var pool = AD_POOL.filter(function (v) { return v !== ans; }), pick3 = [];
    while (pick3.length < 3 && pool.length) {
      pick3.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
    }
    var all = pick3.concat([ans]);
    for (var j = all.length - 1; j > 0; j--) {
      var k = Math.floor(Math.random() * (j + 1)), t = all[j]; all[j] = all[k]; all[k] = t;
    }
    return all;
  }
  function showAd() {
    if (!LIVE.on) return;
    ac();
    var ep = ++LIVE.epoch;
    brkSeq++;
    LIVE.type = "ad";
    LIVE.replay = null;
    if (brkTimerId) { clearTimeout(brkTimerId); brkTimerId = null; }
    LIVE.dmCount = 0;
    LIVE.startR = LIVE.right || 0;
    LIVE.startA = LIVE.asked || 0;
    renderCombo();
    var items = [pickFresh(ADS, "adA"), pickFresh(ADS, "adB")];
    var k = 0, right = 0, asked = 0, tick = null;
    $("lmCur").textContent = "📣 广告时间";
    $("lmName").textContent = "· 限时听写";
    $("progTitle").textContent = "📣 广告口播 · AD SPOT";
    $("feedback").hidden = true; $("feedback").innerHTML = "";
    boothClearFlash();
    setDir("广告只放一遍，数字和时刻是重点——8 秒内做决定。");

    function clearTick() { if (tick) { clearInterval(tick); tick = null; } }
    function sayIt(it) { LIVE.replay = function () { speak(it.say, { voice: "host" }); }; speak(it.say, { voice: "host" }); }
    function withReplay(it) {
      $("ctrRow").innerHTML = '<button class="cbtn warm" id="btnAdReplay">🔊 再听一遍</button>';
      $("btnAdReplay").onclick = function () { sayIt(it); };
    }
    function countdown(sec, it, onEnd) {
      clearTick();
      var left = sec;
      $("ctrRow").innerHTML = '<span class="ad-cd" id="adCd">' + left + "s</span>" +
        '<button class="cbtn" id="btnAdReplay">🔊 再听一遍</button>';
      $("btnAdReplay").onclick = function () { sayIt(it); };
      tick = setInterval(function () {
        if (!LIVE.on || ep !== LIVE.epoch) { clearTick(); return; }   // 换档/下播就别再跳秒
        left--;
        var el = $("adCd");
        if (el) el.textContent = left + "s";
        if (left <= 0) { clearTick(); onEnd(); }
      }, 1000);
    }
    function ask() {
      var it = items[k];
      var opts = adOpts(it.ans);
      if (LIVE.on && ep === LIVE.epoch) withReplay(it);
      $("progBody").innerHTML = '<div class="script"><b style="color:var(--am)">📣 广告</b> ' + esc(it.ask) + "</div>" +
        '<div class="choices" id="adQ" style="margin-top:9px">' + opts.map(function (v, i) {
          return '<button class="choice" data-v="' + esc(v) + '"><span class="k">' + "ABCD"[i] + "</span>" + esc(v) + "</button>";
        }).join("") + "</div>";
      var locked = false;
      $("progBody").querySelectorAll(".choice").forEach(function (b) {
        b.onclick = function () {
          if (locked || ep !== LIVE.epoch) return;
          locked = true;
          var v = b.getAttribute("data-v"), good = v === it.ans;
          b.classList.add(good ? "right" : "wrong");
          if (good) {
            var cs = $("progBody").querySelectorAll(".choice");
            for (var i = 0; i < cs.length; i++) if (cs[i].getAttribute("data-v") === it.ans) cs[i].classList.add("right");
          }
          var q = $("adQ"); if (q) q.classList.add("locked");
          asked++; if (good) right++;
          var fb = $("feedback"); fb.hidden = false;
          fb.innerHTML = good
            ? '<span class="ok">✔ 抓到了</span> <span class="d">原文：' + esc(it.say) + "</span>"
            : '<span class="no">✘ 差一点</span> <span class="d">正解 ' + esc(it.ans) + " · 原文：" + esc(it.say) + "</span>";
          if (good) { SFX.good(); gain(8); addHeat(); hitCombo(); }
          else { SFX.bad(); gain(-4); resetHeat(); LIVE.misses.push({ t: it.ask, m: "正解：" + it.ans }); }
          saveLive();
          setTimeout(function () {
            if (!LIVE.on || ep !== LIVE.epoch) return;
            k++;
            if (k >= items.length) finish(); else run();
          }, 1600);
        };
      });
    }
    function run() {
      var it = items[k];
      $("feedback").hidden = true; $("feedback").innerHTML = "";
      $("progBody").innerHTML = '<div class="script"><b style="color:var(--am)">📣 口播 ' + (k + 1) + "/" + items.length +
        "</b> 主播正在念，别急着看选项。</div>" +
        '<div class="choices" id="adQ" style="margin-top:9px"></div>';
      sayIt(it);
      countdown(8, it, ask);
    }
    function finish() {
      clearTick();
      LIVE.right += right; LIVE.asked += asked;
      showDone(ep, "广告 " + right + "/" + asked + (right === asked ? " · 数字全抓到" : " · 数字再抠一抠"));
    }
    run();
  }

  function showRequest() {
    if (!LIVE.on) return;
    if (!store.queue.length) { nextShow(false); return; }
    ac();
    var it = store.queue[0];
    it.tries = (it.tries || 0) + 1;
    var ep = ++LIVE.epoch;          // 点播自占一个档位号
    brkSeq++;
    LIVE.type = "req";
    LIVE.replay = null;
    if (brkTimerId) { clearTimeout(brkTimerId); brkTimerId = null; }
    $("lmCur").textContent = "📮 听众点播";
    $("lmName").textContent = "· 待清 " + store.queue.length + " 条";
    $("progTitle").textContent = "📮 听众点播 · REQUEST LINE";
    $("progSub").textContent = (it.err >= 2 ? "这条你已经错两次了" :
      it.stage >= 1 ? "上次答对了，这回再验一遍" : "上次这句你没听清") + "——有听众把它点回来了";
    setDir("听众点错了这一条，先听原文，别急着选。");
    $("feedback").hidden = true; $("feedback").innerHTML = "";
    boothClearFlash();
    var order = shuffle(it.opts.map(function (_, i) { return i; }));
    var src = it.src || "";                 // 原文：老存档没有这个字段，只放题干音频
    var audio = src || it.say || it.stem;
    $("ctrRow").innerHTML = '<button class="cbtn warm" id="btnReqReplay">▶ 再听一遍</button>' +
      (src ? '<button class="cbtn" id="btnReqSlow">🐢 慢速</button>' +
             '<button class="cbtn" id="btnReqSrc">📄 原文</button>' : "");
    $("progBody").innerHTML =
      '<div class="script"><b style="color:var(--am)">📮 点播</b> ' + esc(it.stem) + "</div>" +
      (src ? '<div class="rq-src" id="rqSrc">' + esc(src) + "</div>" : "") +
      '<div class="choices" id="reqOpts" style="margin-top:9px">' +
        order.map(function (oi, slot) {
          return '<button class="choice" data-oi="' + oi + '"><span class="k">' + "ABCD"[slot] + "</span>" + esc(it.opts[oi]) + "</button>";
        }).join("") + "</div>";
    function playIt(rate) {
      LIVE.replay = function () { playIt(rate); };
      speak(audio, { voice: it.voice || "caller", rate: rate || 0.95 });
    }
    $("btnReqReplay").onclick = function () { playIt(0.95); };
    if (src) {
      $("btnReqSlow").onclick = function () { playIt(0.7); };
      $("btnReqSrc").onclick = function () {
        var el = $("rqSrc");
        if (!el) return;
        var on = el.classList.toggle("on");
        $("btnReqSrc").textContent = on ? "📄 收起原文" : "📄 原文";
        if (on) el.scrollTop = 0;
      };
    }
    playIt(0.95);

    var answered = false;
    $("progBody").querySelectorAll(".choice").forEach(function (b) {
      b.onclick = function () {
        if (answered || ep !== LIVE.epoch) return;
        answered = true;
        var oi = +b.dataset.oi, good = oi === it.ok;
        b.classList.add(good ? "right" : "wrong");
        if (!good) $("progBody").querySelectorAll(".choice")[order.indexOf(it.ok)].classList.add("right");
        $("reqOpts").classList.add("locked");
        var fb = $("feedback"); fb.hidden = false;
        if (good) {
          SFX.good();
          var k = norm(it.key || it.stem), idx = -1;
          for (var i = 0; i < store.queue.length; i++) if (norm(store.queue[i].key || store.queue[i].stem) === k) { idx = i; break; }
          var again = false;
          if (idx >= 0) {
            var q = store.queue[idx];
            if ((q.err || 1) >= 2 && (q.stage || 0) < 1) {
              // 错两次的句子答对一次不算清：回炉到队尾，过一阵再验
              q.stage = 1; q.last = Date.now();
              store.queue.splice(idx, 1); store.queue.push(q);
              again = true;
              store.sponsor += 10;
            } else {
              store.queue.splice(idx, 1);
              store.sponsor += 25;
              store.stats.requests++;
              LIVE.reqCleared = (LIVE.reqCleared || 0) + 1;
            }
            save();
          }
          gain(again ? 8 : 14);
          addHeat();
          hitCombo();
          fb.innerHTML = again
            ? '<span class="ok">✔ 这回对了。</span> <span class="d">但这条你错过两次——已放回队尾，过一阵再验一遍。赞助金 +10。</span>'
            : '<span class="ok">✔ 这条点播清了。</span> <span class="d">听众很满意，赞助金 +25。</span>' +
              (store.queue.length ? ' <span class="d">还剩 ' + store.queue.length + " 条。</span>" : ' <span class="d">单子清空了。</span>');
        } else {
          SFX.bad(); resetHeat();
          it.err = (it.err || 1) + 1;                     // 错一次记一次，两条以上的句子不会被挤出单子
          var ki = norm(it.key || it.stem), mi = -1;
          for (var j = 0; j < store.queue.length; j++) if (norm(store.queue[j].key || store.queue[j].stem) === ki) { mi = j; break; }
          if (mi >= 0) { var qq = store.queue.splice(mi, 1)[0]; qq.last = Date.now(); store.queue.push(qq); }
          trimQueue(); save();
          fb.innerHTML = '<span class="no">✘ 又错了。</span> <span class="d">正解：' + esc(it.opts[it.ok]) + " —— 这条还在点播单里" +
            (it.err >= 2 ? "（已错 " + it.err + " 次，不会再被挤掉）" : "") + "。</span>";
          if (loseSignal(1)) return;
        }
        checkAch();
        setTimeout(function () {
          if (ep !== LIVE.epoch) return;
          var note = good ? "点播处理完，切回今晚的节目单。" : "这条没答对，先放回点播单。";
          curtain("广告时间 · 10 秒", note, 1600, function () {
            if (LIVE.on) { LIVE.justReq = true; nextShow(false); }
          });
        }, 1500);
      };
    });
  }

  /* =============================================================
     突发事故：停电 / 陌生信号 / 天线偏移（每档结束随机触发）
     ============================================================= */
  function showCrisis(kind) {
    if (!LIVE.on) return;
    // 老张：每夜免费挡一次事故
    if (CAST().perk === "crisis" && !LIVE.castUsed) {
      LIVE.castUsed = true;
      crisisCovered();
      return;
    }
    store.stats.crisis++;
    kind = kind || pick(["power", "mystery", "storm", "tape", "drunk", "ad"]);
    var ep = ++LIVE.epoch;
    brkSeq++;
    LIVE.replay = null;
    ac(); SFX.alarm();
    $("lmCur").textContent = "⚠️ 突发事故";
    $("lmName").textContent = "· 直播中断";
    $("feedback").hidden = true; $("feedback").innerHTML = "";
    boothClearFlash();
    $("ctrRow").innerHTML = "";
    if (kind === "power") crisisPower(ep);
    else if (kind === "mystery") crisisMystery(ep);
    else if (kind === "tape") crisisTape(ep);
    else if (kind === "drunk") crisisDrunk(ep);
    else if (kind === "ad") crisisAd(ep);
    else crisisStorm(ep);
  }

  function crisisPower(ep) {
    $("progTitle").textContent = "⚡ 突然停电";
    $("progSub").textContent = "整条街的电压抖了一下";
    $("progBody").innerHTML = '<div class="crisis">' +
      '<div class="crisis-tag">POWER OUTAGE</div>' +
      '<div class="crisis-ico">⚡</div>' +
      '<div class="crisis-t">控制室的灯灭了三秒</div>' +
      '<div class="crisis-s">备用电源顶上来，节目没断——但信号掉了一格。<br>电力公司第二天赔了一笔钱。</div></div>';
    store.sponsor += 35; save();
    setTimeout(function () {
      if (ep !== LIVE.epoch || !LIVE.on) return;
      if (loseSignal(1)) return;
      renderGear();
      curtain("备用电源 · 已接管", "信号 -1，赞助金 +35。", 1600, function () {
        if (LIVE.on) continueSession();
      });
    }, 2300);
  }

  function crisisStorm(ep) {
    $("progTitle").textContent = "🌪 天线被吹歪了";
    $("progSub").textContent = "风从西边来，信号在抖";
    var canPay = store.sponsor >= 40;
    $("progBody").innerHTML = '<div class="crisis">' +
      '<div class="crisis-tag">AERIAL DAMAGE</div>' +
      '<div class="crisis-ico">🌪</div>' +
      '<div class="crisis-t">天线偏了十五度</div>' +
      '<div class="crisis-s">硬撑：信号掉一格。<br>花 40 赞助金请值班工上塔：信号保住。</div></div>';
    $("ctrRow").innerHTML = '<button class="cbtn warm" id="btnFix">🔧 花 40 赞助金修</button>' +
      '<button class="cbtn" id="btnRough">硬撑着播</button>';
    var fx = $("btnFix");
    if (!canPay) { fx.disabled = true; fx.textContent = "💰 赞助金不够"; }
    fx.onclick = function () {
      if (ep !== LIVE.epoch || store.sponsor < 40) return;
      store.sponsor -= 40; save(); renderGear(); SFX.good();
      curtain("修好了", "信号一格没掉，赞助金 -40。", 1400, function () {
        if (LIVE.on) continueSession();
      });
    };
    $("btnRough").onclick = function () {
      if (ep !== LIVE.epoch) return;
      if (loseSignal(1)) return;
      curtain("硬撑过去了", "信号 -1。", 1400, function () {
        if (LIVE.on) continueSession();
      });
    };
  }

  function crisisMystery(ep) {
    var arr = pick(DECK), word = arr[0], pos = arr[1], meaning = arr[2];
    var wrongs = [], guard = 0;
    while (wrongs.length < 3 && guard++ < 80) {
      var x = pick(DECK)[0];
      if (x !== word && wrongs.indexOf(x) < 0) wrongs.push(x);
    }
    var opts = [word].concat(wrongs);
    var order = shuffle(opts.map(function (_, i) { return i; }));
    $("progTitle").textContent = "📡 串进来一段陌生信号";
    $("progSub").textContent = "一个词从杂音里浮出来——听清它";
    $("progBody").innerHTML =
      '<div class="crisis"><div class="crisis-tag">SIGNAL BLEED</div>' +
      '<div class="crisis-ico">📡</div>' +
      '<div class="crisis-t">有个声音挤进了你的频率</div>' +
      '<div class="crisis-s">听一遍，把它认出来。认对了赞助商加钱，认错了掉信号。</div></div>' +
      '<div class="choices" id="criOpts" style="margin-top:11px">' +
        order.map(function (oi, slot) {
          return '<button class="choice" data-oi="' + oi + '"><span class="k">' + "ABCD"[slot] + "</span>" + esc(opts[oi]) + "</button>";
        }).join("") + "</div>";
    $("ctrRow").innerHTML = '<button class="cbtn warm" id="btnCriReplay">▶ 再听一遍</button>';
    function playIt() { LIVE.replay = playIt; speak(word, { voice: "word" }); }
    $("btnCriReplay").onclick = playIt;
    playIt();

    var answered = false;
    $("progBody").querySelectorAll(".choice").forEach(function (b) {
      b.onclick = function () {
        if (answered || ep !== LIVE.epoch) return;
        answered = true;
        var oi = +b.dataset.oi, good = oi === 0;
        b.classList.add(good ? "right" : "wrong");
        if (!good) $("progBody").querySelectorAll(".choice")[order.indexOf(0)].classList.add("right");
        $("criOpts").classList.add("locked");
        var fb = $("feedback"); fb.hidden = false;
        if (good) {
          SFX.good(); store.sponsor += 45; gain(18); addHeat(); save(); renderGear();
          fb.innerHTML = '<span class="ok">✔ 抓住了。</span> <span class="d">' + esc(word) + " · " + esc(pos) + " " + esc(meaning) + " · 赞助金 +45</span>";
        } else {
          SFX.bad(); resetHeat();
          fb.innerHTML = '<span class="no">✘ 听岔了。</span> <span class="d">是 ' + esc(word) + " · " + esc(pos) + " " + esc(meaning) + "</span>";
          if (loseSignal(1)) return;
        }
        checkAch();
        setTimeout(function () {
          if (ep !== LIVE.epoch) return;
          curtain("切回今晚的节目", "频率重新对准了。", 1500, function () {
            if (LIVE.on) continueSession();
          });
        }, 1700);
      };
    });
  }

  /* 老张替你挡下这一起 */
  function crisisCovered() {
    ac(); SFX.tick();
    store.stats.crisis++; save();
    $("progTitle").textContent = "🔧 老张已经上去了";
    $("progSub").textContent = "你还没反应过来，他已经拎起工具箱";
    $("progBody").innerHTML = '<div class="crisis">' +
      '<div class="crisis-tag">HANDLED</div>' +
      '<div class="crisis-ico">🔧</div>' +
      '<div class="crisis-t">\u201c播你的，这儿有我。\u201d</div>' +
      '<div class="crisis-s">老张蹲在机柜后面，扳手敲了两下。<br>信号一格没掉。这一夜他不会帮你第二次。</div></div>';
    $("ctrRow").innerHTML = "";
    castSay("小事。你继续，别断。");
    setTimeout(function () {
      if (!LIVE.on) return;
      curtain("故障排除了", "信号一格没掉。", 1500, function () {
        if (LIVE.on) continueSession();
      });
    }, 2300);
  }

  /* 磁带卡带 */
  function crisisTape(ep) {
    $("progTitle").textContent = "📼 磁带卡住了";
    $("progSub").textContent = "老机器的通病：带子缠在滚轮上";
    $("progBody").innerHTML = '<div class="crisis">' +
      '<div class="crisis-tag">TAPE JAM</div>' +
      '<div class="crisis-ico">📼</div>' +
      '<div class="crisis-t">下一段录音带缠住了</div>' +
      '<div class="crisis-s">手工理带：要花两分钟，直播间会安静下来（热度 -1）。<br>' +
      '硬拖过去：带子会扯断一小段（信号 -1）。</div></div>';
    $("ctrRow").innerHTML = '<button class="cbtn warm" id="btnTapeA">🖐 手工理带 · 热度 -1</button>' +
      '<button class="cbtn" id="btnTapeB">⏩ 硬拖过去 · 信号 -1</button>';
    $("btnTapeA").onclick = function () {
      if (ep !== LIVE.epoch) return;
      LIVE.heat = Math.max(0, LIVE.heat - 1); renderHeat(); saveLive();
      curtain("带子理好了", "节目继续，只是刚才安静了两分钟。", 1400, function () {
        if (LIVE.on) continueSession();
      });
    };
    $("btnTapeB").onclick = function () {
      if (ep !== LIVE.epoch) return;
      if (loseSignal(1)) return;
      curtain("扯断了一小段", "信号 -1。", 1400, function () {
        if (LIVE.on) continueSession();
      });
    };
  }

  /* 喝醉的听众 */
  function crisisDrunk(ep) {
    $("progTitle").textContent = "🍺 打进来的醉汉";
    $("progSub").textContent = "3 号线那头，有人在哭";
    $("progBody").innerHTML = '<div class="crisis">' +
      '<div class="crisis-tag">DRUNK CALLER</div>' +
      '<div class="crisis-ico">🍺</div>' +
      '<div class="crisis-t">\u201c喂……你听得见吗……\u201d</div>' +
      '<div class="crisis-s">他一直在重复同一句话，说不清自己要什么。<br>' +
      '陪他说两句：热度 -1，但外面的人都听见了（听众 +10）。<br>客气挂断：听众 -10。</div></div>';
    $("ctrRow").innerHTML = '<button class="cbtn warm" id="btnDrA">🎙 陪他说两句 · 热度 -1</button>' +
      '<button class="cbtn" id="btnDrB">☎️ 客气挂断</button>';
    $("btnDrA").onclick = function () {
      if (ep !== LIVE.epoch) return;
      LIVE.heat = Math.max(0, LIVE.heat - 1); renderHeat();
      gain(10); saveLive();
      curtain("他一直说着谢谢", "听众 +10。深夜电台就是干这个的。", 1500, function () {
        if (LIVE.on) continueSession();
      });
    };
    $("btnDrB").onclick = function () {
      if (ep !== LIVE.epoch) return;
      gain(-10); saveLive();
      curtain("你按掉了那路线", "听众 -10。", 1400, function () {
        if (LIVE.on) continueSession();
      });
    };
  }

  /* 广告商临时加单 */
  function crisisAd(ep) {
    $("progTitle").textContent = "💰 广告商临时加单";
    $("progSub").textContent = "对方说：就三十秒";
    $("progBody").innerHTML = '<div class="crisis">' +
      '<div class="crisis-tag">SPONSOR CALL</div>' +
      '<div class="crisis-ico">💰</div>' +
      '<div class="crisis-t">隔壁修车厂想插一段口播</div>' +
      '<div class="crisis-s">接：赞助金 +70，但节目被打断（热度 -1）。<br>' +
      '推：节奏保住了，对方不太高兴（听众 -8）。</div></div>';
    $("ctrRow").innerHTML = '<button class="cbtn warm" id="btnAdA">✅ 接 · 赞助金 +70</button>' +
      '<button class="cbtn" id="btnAdB">❌ 推掉这一单</button>';
    $("btnAdA").onclick = function () {
      if (ep !== LIVE.epoch) return;
      store.sponsor += 70;
      LIVE.heat = Math.max(0, LIVE.heat - 1); renderHeat();
      save(); renderGear(); saveLive();
      curtain("三十秒的口播", "赞助金 +70。", 1400, function () {
        if (LIVE.on) continueSession();
      });
    };
    $("btnAdB").onclick = function () {
      if (ep !== LIVE.epoch) return;
      gain(-8); saveLive();
      curtain("你说了声改天", "听众 -8。节目没被打断。", 1400, function () {
        if (LIVE.on) continueSession();
      });
    };
  }

  // 一档播完：信号 +1；热度满格则插突发；每日挑战三档播完就结算
  function showDone(ep, note) {
    if (!LIVE.on) return;
    if (ep !== undefined && ep !== LIVE.epoch) return;   // 迟到的旧档回调，丢掉
    if (LIVE.doneEpoch === LIVE.epoch) return;           // 同一档只结算一次
    LIVE.doneEpoch = LIVE.epoch;
    SFX.tick();
    $("curtain").classList.remove("on");
    if (!LIVE.on) return;
    gainSignal();
    // 第六夜通关：赞助商名录，每档结算额外 +30
    if (store.night.cur > 6 && !LIVE.daily) store.sponsor += 30;
    store.stats.maxShow = Math.max(store.stats.maxShow, LIVE.idx);
    // 这一档的答对数/题数：供复盘折线（只记差值，不影响原有累计口径）
    var hr = Math.max(0, (LIVE.right || 0) - (LIVE.startR || 0));
    var ha = Math.max(0, (LIVE.asked || 0) - (LIVE.startA || 0));
    if (ha) {
      store.hist.push({ d: todayStr(), r: hr, a: ha });
      while (store.hist.length > 60) store.hist.shift();
    }
    // 叙事弧：一晚上真的把三种节目各播过一遍才算（编排板撤掉后不再开场即白给）
    if (!LIVE.taste && !LIVE.arcDone) {
      LIVE.played = LIVE.played || {};
      LIVE.played[LIVE.type] = 1;
      if (LIVE.played.call && LIVE.played.news && LIVE.played.letter) {
        LIVE.arcDone = true; store.stats.arc++; save();
      }
    }
    checkAch();
    saveLive();
    // 试听档一档即收：不插突发/事故/广告，直接进收尾卡，别让新用户在样板间里遇到随机加戏
    if (LIVE.taste) { finishTaste(); return; }
    // 生涯：每档播完推进目标
    if (LIVE.night) {
      nightTick();
      if (nightGoalMet()) { finishNight(true); return; }
      if (LIVE.night.cnt.shows >= LIVE.night.max) { finishNight(false); return; }
    }
    if (LIVE.breakPending) {
      LIVE.breakPending = false; LIVE.heat = 0; renderHeat(); saveLive();
      curtain("⚠️ 信号被抢占", "热度冲到顶了——插播一条突发新闻。", 1700, function () {
        if (LIVE.on) showBreaking();
      });
      return;
    }
    // 突发事故：频率越高越勤（18% → 42%），天气再乘一个系数
    var crisisP = (0.18 + (store.freq | 0) * 0.06) * (WX().crisis || 1);
    if (!LIVE.daily && Math.random() < crisisP) {
      SFX.tick();
      curtain("📻 信号异常", (note ? note + " · " : "") + "机房里有点动静——先把这一下处理掉。", 1500, function () {
        if (LIVE.on) showCrisis();
      });
      return;
    }
    curtain("广告时间 · 15 秒", (note ? note + " " : "") + "天线拧紧一格，信号回到 " + LIVE.signal + " 格。", 2200, function () {
      if (LIVE.on) continueSession();
    });
  }

  // 一档结束后往哪走：每日挑战推进幕次 / 普通连播随机下一档
  function continueSession() {
    if (!LIVE.on) return;
    if (LIVE.daily) {
      LIVE.daily.i++;
      saveLive();
      if (LIVE.daily.i >= LIVE.daily.shows.length) { finishDaily(); return; }
    }
    nextShow(false);
  }

  /* =============================================================
     突发插播：热度满格触发，听完 15 秒内决定播哪条
     ============================================================= */
  var brkTimerId = null, brkSeq = 0;
  function showBreaking() {
    var item = pickFresh(BREAKINGS, "brk");
    var answered = false, myBrk = ++brkSeq;   // 实例号：旧语音的回调不许写进新界面
    LIVE.epoch++;                             // 接手当前档位，旧回调一律作废
    if (brkTimerId) { clearTimeout(brkTimerId); brkTimerId = null; }
    store.stats.brkSeen++;
    LIVE.replay = null;
    ac(); SFX.alarm();
    $("lmCur").textContent = "⚠️ 突发插播";
    $("lmName").textContent = "· 信号被抢占";
    $("progTitle").textContent = "⚡ BREAKING · " + item.tag;
    $("progSub").textContent = "先听完，再决定把哪条信息播出去";
    $("feedback").hidden = true; $("feedback").innerHTML = "";
    boothClearFlash();
    $("ctrRow").innerHTML = '<button class="cbtn warm" id="btnBrk">▶ 再听一遍</button>';
    $("progBody").innerHTML =
      '<div class="brk">' +
        '<div class="brk-tag">BREAKING NEWS</div>' +
        '<div class="brk-line" id="brkHint">导播把稿子推过来了——先听清关键细节。</div>' +
        '<div class="brk-timer" id="brkTimer" hidden><i></i></div>' +
      '</div>' +
      '<div class="choices" id="brkOpts" hidden></div>';
    setDir("⚠️ 突发：把关键信息记下来，一会儿要复述给听众。");

    function play(rate) {
      LIVE.replay = function () { play(rate); };
      speak(item.text, { voice: "urgent", rate: rate, onend: arm });
    }
    $("btnBrk").onclick = function () { ac(); play(1); };
    play(1);

    // 语音放完才亮选项 + 起 15 秒倒计时
    function arm() {
      if (answered || myBrk !== brkSeq) return;
      var box = $("brkOpts");
      if (!box || box.dataset.armed) return;
      box.dataset.armed = "1";
      box.hidden = false;
      $("brkHint").textContent = item.q;
      $("brkTimer").hidden = false;
      shuffle(item.opts.map(function (_, i) { return i; })).forEach(function (oi, slot) {
        var b = document.createElement("button");
        b.className = "choice";
        b.innerHTML = '<span class="k">' + "ABCD"[slot] + "</span>" + esc(item.opts[oi]);
        b.onclick = function () { choose(oi); };
        box.appendChild(b);
      });
      brkTimerId = setTimeout(function () { choose(-1); }, 15000);
    }

    function choose(oi) {
      if (answered || myBrk !== brkSeq) return;
      answered = true;
      if (brkTimerId) { clearTimeout(brkTimerId); brkTimerId = null; }
      var good = oi === item.ok;
      var box = $("brkOpts");
      if (box) box.classList.add("locked");
      var tm = $("brkTimer"); if (tm) tm.hidden = true;
      var fb = $("feedback"); fb.hidden = false;
      if (good) {
        store.stats.breaks++;
        gain(40); gainSignal(); SFX.good();
        fb.innerHTML = '<span class="ok">✔ 接住了。</span> <span class="d">' + esc(item.react) + "</span>";
      } else {
        SFX.bad();
        fb.innerHTML = '<span class="no">✘ ' + (oi < 0 ? "超时了" : "播错了") + "。</span> " +
          '<span class="m">' + esc(item.opts[item.ok]) + '</span> <span class="d">信号 -2</span>';
        fbAttachHint(fb, item.text);
        if (loseSignal(2)) return;
      }
      checkAch();
      if (oi >= 0) speak(item.react, { voice: "host" });
      setTimeout(function () {
        if (!LIVE.on) return;
        curtain("突发结束", good ? "信息播对了，听众的信任又厚了一层。信号 +1。" : "听众被误导了，信号掉了两格。", 1900, function () {
          if (LIVE.on) continueSession();
        });
      }, good ? 1500 : 2300);
    }
  }

  // 信号断了 = 挂了
  function gameOver() {
    if (LIVE.night) { finishNight(false); return; }
    LIVE.on = false;
    store.live = null;
    store.plays++;
    if (brkTimerId) { clearTimeout(brkTimerId); brkTimerId = null; }
    var acc = LIVE.asked ? Math.round(LIVE.right / LIVE.asked * 100) : 0;
    if (acc > store.best) store.best = acc;
    save();
    setOnAir(false);
    $("btnStop").hidden = true;
    stopSpeak();
    LIVE.replay = null;
    var grade = acc >= 90 ? "S" : acc >= 72 ? "A" : acc >= 50 ? "B" : "C";
    $("ovGrade").textContent = grade;
    $("ovGrade").className = "grade " + grade;
    $("ovTitle").textContent = "信号断了 · 节目黄了";
    $("ovSub").innerHTML = "撑了 <b style=\"color:var(--am)\">" + LIVE.idx + "</b> 档，最后一次答错，天线彻底哑了。<br>" +
      (LIVE.delta >= 0
        ? '<span class="up">这一场净增 ' + LIVE.delta + " 位听众</span>"
        : '<span class="down">这一场掉了 ' + Math.abs(LIVE.delta) + " 位听众</span>");
    $("ovStats").innerHTML =
      "<div><b>" + LIVE.right + "/" + LIVE.asked + "</b>答对</div>" +
      "<div><b>" + acc + "%</b>正确率</div>" +
      "<div><b>" + LIVE.idx + "</b>撑过档数</div>" +
      "<div><b>" + store.listeners + "</b>当前听众</div>";
    renderMisses();
    var acts = $("ovActs");
    acts.innerHTML = "";
    [
      { label: "重新开播", cls: "main", fn: function () { closeOv(); startSession(); } },
      { label: "回控制台", cls: "ghost", fn: function () { closeOv(); goHome(); } }
    ].forEach(function (a) {
      var btn = document.createElement("button");
      btn.className = "ov-btn " + a.cls; btn.textContent = a.label; btn.onclick = a.fn;
      acts.appendChild(btn);
    });
    $("overlay").classList.add("is-open");
    checkAch();
    refreshHome();
  }

  function renderMisses() {
    var mb = $("missBox"), ml = $("missList");
    mb.querySelector(".miss-head").textContent = "复盘 · 点喇叭重听";   // 特辑结局会改这个标题，这里复位
    ml.innerHTML = "";
    var oldc = mb.querySelector(".nchart");
    if (oldc) oldc.remove();                       // 每次重画，别叠
    if (!LIVE.misses.length) { mb.hidden = true; return; }
    mb.hidden = false;
    var chart = nightChart();
    if (chart) mb.insertAdjacentHTML("beforeend", chart);
    LIVE.misses.slice(-20).reverse().forEach(function (m) {
      var row = document.createElement("div");
      row.className = "miss";
      var isWord = m.t.split(" ").length === 1 && /^[a-zA-Z'-]+$/.test(m.t);
      row.innerHTML = (isWord ? '<button class="sp">🔊</button>' : "") +
        '<span class="w">' + esc(m.t) + "</span><span class='m'>" + esc(m.m) + "</span>";
      if (isWord) row.querySelector(".sp").onclick = function () { speak(m.t, { voice: "word", rate: 0.72 }); };
      ml.appendChild(row);
    });
  }

  // 复盘折线：最近 12 档的每档正确率（绿 ≥80%、黄 ≥50%、红 <50%）
  function nightChart() {
    var h = (store.hist || []).slice(-12);
    if (h.length < 2) return "";
    var W = 250, H = 56, pad = 10, n = h.length;
    var pts = h.map(function (x, i) {
      var p = x.a ? Math.max(0, Math.min(1, x.r / x.a)) : 0;
      return [pad + i * (W - pad * 2) / (n - 1), H - pad - p * (H - pad * 2), p];
    });
    var d = pts.map(function (p, i) { return (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1); }).join(" ");
    var dot = pts.map(function (p) {
      return '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="2.2" fill="' +
        (p[2] >= 0.8 ? "#3ddc84" : p[2] >= 0.5 ? "#ffc478" : "#ff5f8f") + '"/>';
    }).join("");
    return '<div class="nchart"><svg viewBox="0 0 ' + W + " " + H + '">' +
      '<line x1="' + pad + '" y1="' + (H - pad) + '" x2="' + (W - pad) + '" y2="' + (H - pad) + '" stroke="rgba(255,255,255,.14)"/>' +
      '<line x1="' + pad + '" y1="' + (H / 2) + '" x2="' + (W - pad) + '" y2="' + (H / 2) + '" stroke="rgba(255,255,255,.07)" stroke-dasharray="3 3"/>' +
      '<path d="' + d + '" fill="none" stroke="#5aa0ff" stroke-width="1.6" stroke-linejoin="round"/>' + dot +
      '</svg><span class="nc-t">最近 ' + n + " 档 · 每档正确率</span></div>";
  }

  /* =============================================================
     成就
     ============================================================= */
  var ACHS = [
    { id:"first",   ico:"📻", n:"第一次开播", d:"有听众了，哪怕只有三十二位。", test:function () { return store.plays >= 1 || LIVE.idx >= 1; } },
    { id:"three",   ico:"🎚", n:"撑过三档", d:"一晚连播三档不掉线。", test:function () { return store.stats.maxShow >= 3; } },
    { id:"five",    ico:"🌙", n:"五档不眠", d:"连播五档，天快亮了。", test:function () { return store.stats.maxShow >= 5; } },
    { id:"ten",     ico:"🌃", n:"十档长夜", d:"连播十档，城市的灯都熄了。", test:function () { return store.stats.maxShow >= 10; } },
    { id:"perfect", ico:"💎", n:"零失误一档", d:"一整档节目全对。", test:function () { return store.stats.perfect >= 1; } },
    { id:"brk1",    ico:"⚡", n:"接住突发", d:"第一次在突发插播里播对关键信息。", test:function () { return store.stats.breaks >= 1; } },
    { id:"brk3",    ico:"🚨", n:"突发老手", d:"累计接住三次突发插播。", test:function () { return store.stats.breaks >= 3; } },
    { id:"aud500",  ico:"📶", n:"五百听众", d:"听众破 500，进城市深夜档。", test:function () { return store.listeners >= 500; } },
    { id:"aud2000", ico:"🏙", n:"传说之夜", d:"听众破 2000。", test:function () { return store.listeners >= 2000; } },
    { id:"streak3", ico:"🔥", n:"连续三晚", d:"连着三晚开播。", test:function () { return store.streak >= 3; } },
    { id:"warm100", ico:"🎧", n:"热耳一百题", d:"热耳累计答对一百题。", test:function () { return store.stats.warmRight >= 100; } },
    { id:"req5",    ico:"📮", n:"点播回执", d:"清掉五条听众点播。", test:function () { return store.stats.requests >= 5; } },
    { id:"req20",   ico:"🗂", n:"零存稿", d:"清掉二十条听众点播——错过的都补回来了。", test:function () { return store.stats.requests >= 20; } },
    { id:"cri3",    ico:"🛠", n:"抢修能手", d:"处理三起直播事故。", test:function () { return store.stats.crisis >= 3; } },
    { id:"cri10",   ico:"⚡", n:"机房老鬼", d:"处理十起直播事故。", test:function () { return store.stats.crisis >= 10; } },
    { id:"gear",    ico:"🎛", n:"设备党", d:"把任意一件设备升到满级。", test:function () {
        for (var i = 0; i < GEAR.length; i++) if (gearLv(GEAR[i].k) >= 3) return true;
        return false;
      } },
    { id:"freq5",   ico:"📻", n:"九十九点九", d:"在 99.9 极频上开播。", test:function () { return (store.freq | 0) === 4 && store.plays >= 1; } },
    { id:"rank8",   ico:"👑", n:"传说级频率", d:"听众破七千五，站上最后一档。", test:function () { return store.listeners >= 7500; } },
    { id:"n1",      ico:"🗝", n:"第一夜", d:"撑过夜班生涯的第一夜。", test:function () { return store.night.done.length >= 1; } },
    { id:"n3",      ico:"🌗", n:"连过三夜", d:"夜班日志写到第三页。", test:function () { return store.night.done.length >= 3; } },
    { id:"n7",      ico:"🏮", n:"七夜之后", d:"七夜全部撑完——这家电台归你了。", test:function () { return store.night.done.length >= 7; } },
    { id:"wxall",   ico:"🌦", n:"六种天", d:"经历过全部六种夜间天气。", test:function () {
        return Object.keys(store.stats.wxSeen || {}).length >= Object.keys(WEATHERS).length;
      } },
    { id:"arc",     ico:"🎚", n:"叙事弧", d:"按对谈 → 快讯 → 来信排出一整晚。", test:function () { return store.stats.arc >= 1; } },
    { id:"bond",    ico:"🤝", n:"老搭档", d:"和一位搭档的默契升到 Lv.3。", test:function () { return bondLv() >= 3; } },
    { id:"nightsp", ico:"🎛", n:"设备全满", d:"四件设备全部升到满级。", test:function () {
        for (var i = 0; i < GEAR.length; i++) if (gearLv(GEAR[i].k) < 3) return false;
        return true;
      } }
  ];

  var toastTid = null;
  function toast(txt) {
    var t = $("toast");
    if (!t) return;
    t.textContent = txt;
    t.classList.add("on");
    if (toastTid) clearTimeout(toastTid);
    toastTid = setTimeout(function () { t.classList.remove("on"); }, 2800);
  }
  function renderAchCount() {
    var el = $("achCount");
    if (el) el.textContent = "(" + Object.keys(store.ach).length + "/" + ACHS.length + ")";
  }
  function checkAch() {
    var got = [];
    ACHS.forEach(function (a) {
      if (store.ach[a.id]) return;
      var ok = false;
      try { ok = !!a.test(); } catch (e) { ok = false; }
      if (ok) { store.ach[a.id] = todayStr(); got.push(a.n); }
    });
    if (got.length) { save(); SFX.ach(); toast("🏅 成就解锁 · " + got.join(" · ")); }
    renderAchCount();
  }
  function openAch() {
    var grid = $("achGrid");
    grid.innerHTML = "";
    ACHS.forEach(function (a) {
      var on = !!store.ach[a.id];
      var d = document.createElement("div");
      d.className = "ach" + (on ? " on" : "");
      d.innerHTML = '<span class="ico">' + a.ico + "</span>" +
        '<span class="n">' + esc(a.n) + "</span>" +
        '<span class="d">' + esc(on ? "✔ " + store.ach[a.id] + " 解锁" : a.d) + "</span>";
      grid.appendChild(d);
    });
    $("achHit").textContent = Object.keys(store.ach).length + " / " + ACHS.length;
    $("achSheet").classList.add("on");
  }
  function markPerfect() { store.stats.perfect++; save(); }

  /* =============================================================
     每日挑战：按日期定种子，三档固定顺序、固定题目
     ============================================================= */
  function fnv1a(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function mulberry(seed) {
    var s = seed >>> 0;
    return function () {
      s = (s + 0x6D2B79F5) >>> 0;
      var t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function dailyPlan() {
    var d = todayStr(), r = mulberry(fnv1a("mf-" + d));
    // 每日挑战仍是三档固定卷：声轨校对只进自由播出与编排
    var types = SHOW_TYPES.filter(function (t) { return t !== "proof"; });
    for (var i = types.length - 1; i > 0; i--) {
      var j = Math.floor(r() * (i + 1)), t = types[i]; types[i] = types[j]; types[j] = t;
    }
    var pool = { call: CALLS, news: NEWS, letter: LETTERS };
    return {
      date: d, i: 0,
      shows: types.map(function (t) {
        var arr = pool[t];
        return { type: t, item: arr[Math.floor(r() * arr.length)] };
      })
    };
  }
  function startDaily() {
    if (LIVE.on) return;
    var plan = dailyPlan();
    if (store.daily && store.daily.date === plan.date &&
        !confirm("今天的挑战已经做过（" + store.daily.grade + "）。再来一次不覆盖成绩，继续？")) return;
    startSession(plan);
  }
  function finishDaily() {
    var right = LIVE.right, asked = LIVE.asked;
    var acc = asked ? Math.round(right / asked * 100) : 0;
    var grade = acc >= 90 ? "S" : acc >= 72 ? "A" : acc >= 50 ? "B" : "C";
    LIVE.on = false;
    store.live = null;
    store.plays++;
    store.daily = { date: todayStr(), right: right, asked: asked, grade: grade };
    if (acc > store.best) store.best = acc;
    save();
    setOnAir(false);
    $("btnStop").hidden = true;
    stopSpeak();
    $("ovGrade").textContent = grade;
    $("ovGrade").className = "grade " + grade;
    $("ovTitle").textContent = "今日挑战 · 完成";
    $("ovSub").innerHTML = "三档固定题目全部播完，成绩已记进今天。<br>明天零点换一套新的。";
    $("ovStats").innerHTML =
      "<div><b>" + right + "/" + asked + "</b>答对</div>" +
      "<div><b>" + acc + "%</b>正确率</div>" +
      "<div><b>" + LIVE.idx + "</b>播过档数</div>" +
      "<div><b>" + store.listeners + "</b>当前听众</div>";
    renderMisses();
    var acts = $("ovActs");
    acts.innerHTML = "";
    [
      { label: "回控制台", cls: "main", fn: function () { closeOv(); goHome(); } },
      { label: "自由开播", cls: "ghost", fn: function () { closeOv(); startSession(); } }
    ].forEach(function (a) {
      var btn = document.createElement("button");
      btn.className = "ov-btn " + a.cls; btn.textContent = a.label; btn.onclick = a.fn;
      acts.appendChild(btn);
    });
    $("overlay").classList.add("is-open");
    checkAch(); refreshHome();
  }

  /* =============================================================
     节目四：声轨校对（磁带 A/B 操作台）
     两盘带讲同一件事，标出真有出入的条目，再回听差异句
     ============================================================= */
  var TAKES = [
    { tag: "早班出发", sub: "机场 · MORNING DESK",
      a: ["Morning desk. Flight two eighteen to Lisbon, seven forty, gate three.",
          "Boarding is on time. The counter closes at nine, hand luggage only."],
      b: ["Morning desk. Flight two eighteen to Lisbon, seven fourteen, gate eight.",
          "Boarding is twenty minutes late. The counter closes at nine, hand luggage only."],
      claims: [
        { txt: "出发时间：A 面 7:40，B 面 7:14", real: true,
          say: "Flight two eighteen to Lisbon, seven fourteen, gate eight." },
        { txt: "登机口：A 面 3 号，B 面 8 号", real: true,
          say: "Flight two eighteen to Lisbon, seven fourteen, gate eight." },
        { txt: "登机状态：A 面准点，B 面晚 20 分钟", real: true,
          say: "Boarding is twenty minutes late." },
        { txt: "航班号：A 面 218，B 面 281", real: false },
        { txt: "目的地：A 面里斯本，B 面马德里", real: false },
        { txt: "柜台关闭：A 面 9 点，B 面 10 点", real: false }
      ] },
    { tag: "街区开放时间", sub: "图书馆 · CITY DESK",
      a: ["The Fourth Street library will stay open until midnight on Fridays, starting next week.",
          "The reading room moves to the second floor, and the late desk takes returns until eleven."],
      b: ["The Fourth Street library will stay open until ten on Saturdays, starting next week.",
          "The reading room moves to the fourth floor, and the late desk takes returns until eleven."],
      claims: [
        { txt: "关门时间：A 面午夜，B 面 10 点", real: true,
          say: "The Fourth Street library will stay open until ten on Saturdays, starting next week." },
        { txt: "开放日：A 面周五，B 面周六", real: true,
          say: "The Fourth Street library will stay open until ten on Saturdays, starting next week." },
        { txt: "阅览室楼层：A 面二楼，B 面四楼", real: true,
          say: "The reading room moves to the fourth floor, and the late desk takes returns until eleven." },
        { txt: "图书馆位置：A 面第四街，B 面第五街", real: false },
        { txt: "开始时间：A 面下周，B 面下个月", real: false },
        { txt: "还书台：A 面 10 点，B 面 11 点", real: false }
      ] },
    { tag: "半城封路", sub: "路况 · TRAFFIC",
      a: ["Highway nine is closed between exits four and six because of flooding.",
          "Detour signs are up on both sides, and the old bridge is still open."],
      b: ["Highway six is closed between exits four and nine because of flooding.",
          "Detour signs are up on both sides, and the old bridge is closed."],
      claims: [
        { txt: "公路编号：A 面 9 号，B 面 6 号", real: true,
          say: "Highway six is closed between exits four and nine because of flooding." },
        { txt: "封闭区间：A 面 4–6 号出口，B 面 4–9 号出口", real: true,
          say: "Highway six is closed between exits four and nine because of flooding." },
        { txt: "老桥：A 面还开着，B 面封了", real: true,
          say: "Detour signs are up on both sides, and the old bridge is closed." },
        { txt: "封闭原因：A 面洪水，B 面施工", real: false },
        { txt: "绕行标志：A 面只放了一侧，B 面两侧都放", real: false },
        { txt: "封闭方向：A 面只封一边，B 面两边都封", real: false }
      ] }
  ];

  function showProof() {
    var take = LIVE.forced || pickFresh(TAKES, "proof");
    LIVE.cur = take; LIVE.curKey = "proof";
    var ep = LIVE.epoch;
    var picked = {}, played = { a: 0, b: 0 }, viewed = false, locked = false, cur = "a";

    $("progTitle").textContent = "🎚 声轨校对 · " + take.tag;
    $("progSub").textContent = take.sub + " · 两盘同一件事，只标真的有出入";

    function tape(k, label) {
      return '<div class="ab-tape" id="abT' + k + '">' +
        '<div class="ab-hd"><span class="ab-k">' + label + "</span><span class=\"ab-reel\"></span></div>" +
        '<button class="cbtn ab-btn" id="abPlay' + k + '" type="button">▶ 放这一面</button>' +
        '<div class="ab-lines" id="abLines' + k + '"></div></div>';
    }

    $("progBody").innerHTML =
      '<div class="script" id="abBrief">📼 A 面与 B 面录的是同一件事。两盘各放一遍，把<b>真有出入</b>的条目勾出来——' +
        '两盘一致、或两边都没提的，别勾。放不出来就点「看稿校对」，照样能查。</div>' +
      '<div class="ab-wrap">' + tape("a", "A 面 · TAKE A") + tape("b", "B 面 · TAKE B") + "</div>" +
      '<div class="choices-head"><span id="abHead">校对单 · 逐条判断（1–6 键也可）</span>' +
        '<button id="abView" type="button">👁 看稿校对</button></div>' +
      '<div class="ab-check" id="abCheck"></div>';

    var box = $("abCheck");
    take.claims.forEach(function (c, i) {
      var b = document.createElement("button");
      b.className = "ab-claim"; b.type = "button";
      b.dataset.i = i;
      b.innerHTML = '<span class="ab-n" style="flex:none;font-size:9px;color:rgba(198,216,232,.45);padding-top:2px">' +
          (i + 1) + '</span><span class="ab-c-t">' + esc(c.txt) + "</span>";
      b.onclick = function () {
        if (locked) return;
        picked[i] = !picked[i];
        b.classList.toggle("on", !!picked[i]);
        SFX.tick();
      };
      box.appendChild(b);
    });

    // 放磁带：先亮转轮，念完停（答完之后仍可回听，只是不能再改勾选）
    function play(k) {
      cur = k;
      var t = $("abT" + k);
      if (t) t.classList.add("playing");
      LIVE.replay = function () { play(k); };
      speak(take[k].join(" "), { voice: "news", onend: function () {
        if (t) t.classList.remove("playing");
        played[k] = 1;
        var head = $("abHead");
        if (head && played.a && played.b) head.textContent = "两盘都放过了 · 逐条判断（1–6 键也可）";
      } });
    }
    $("abPlaya").onclick = function () { play("a"); };
    $("abPlayb").onclick = function () { play("b"); };

    function showLines(mark) {
      ["a", "b"].forEach(function (k) {
        var box2 = $("abLines" + k);
        if (!box2) return;
        box2.innerHTML = take[k].map(function (ln, i) {
          // 差异句：按句包含关系标，别要求字符串完全相等（有的句子带台呼前缀）
          var hit = mark && take.claims.some(function (c) {
            return c.real && (ln.indexOf(c.say) >= 0 || c.say.indexOf(ln) >= 0);
          });
          return '<div class="ab-line' + (hit ? " diff" : "") + '"><i>' + (i + 1) + "</i>" + esc(ln) + "</div>";
        }).join("");
      });
    }

    $("abView").onclick = function () {
      if (locked) { showLines(true); return; }
      viewed = true;
      showLines(false);
      $("abView").textContent = "👁 已展开文稿";
      toast("📄 两盘文稿都摊开了——对完记得标在单子上");
    };

    $("ctrRow").innerHTML = '<button class="cbtn warm" id="abSubmit" type="button">✔ 交校对单</button>';
    $("abSubmit").onclick = function () {
      if (locked || !LIVE.on) return;
      locked = true;
      var hits = 0, fp = 0;
      take.claims.forEach(function (c, i) {
        if (c.real && picked[i]) hits++;
        if (!c.real && picked[i]) fp++;
      });
      box.classList.add("locked");
      Array.prototype.forEach.call(box.querySelectorAll(".ab-claim"), function (b) {
        var i = +b.dataset.i, c = take.claims[i], on = !!picked[i];
        b.classList.remove("on");
        var cls = c.real ? (on ? "good" : "miss") : (on ? "bad" : "");
        if (cls) b.classList.add(cls);   // classList.add("") 会抛错，空串别传
        if (c.real) {
          var say = document.createElement("span");
          say.className = "ab-say";
          say.textContent = "B 面原句：" + c.say;
          b.appendChild(say);
          var rb = document.createElement("button");
          rb.type = "button"; rb.className = "ab-rep"; rb.textContent = "↻ 回听";
          rb.onclick = function (e) { e.stopPropagation(); ac(); speak(c.say, { voice: "news" }); };
          b.appendChild(rb);
        }
      });
      showLines(true);
      $("abHead").textContent = "校对结果 · 橙色行是两盘的出入处";
      var fb = $("feedback");
      fb.hidden = false;
      if (hits === 3 && fp === 0) {
        fb.innerHTML = '<span class="ok">✔ 三条全中，零误标</span> <span class="d">出入都落在带上，稿子可以签发了。</span>';
        gain(12); addHeat(); hitCombo(); SFX.good();
      } else {
        fb.innerHTML = '<span class="no">✕ 有漏也有误</span> <span class="d">真出入 ' + hits +
          '/3 条，误标 ' + fp + " 条——橙色行是真正对不上的地方。</span>";
        gain(-3); resetHeat(); SFX.bad();
        LIVE.misses.push({ t: "声轨校对 · " + take.tag, m: "真出入 3 条：时间 / 地点 / 事实各一处" });
      }
      saveLive();
      LIVE.right += hits; LIVE.asked += 3;
      // 结果先留在台面上，让人看带子、回听差异句，再自己收录进广告段
      $("ctrRow").innerHTML =
        '<button class="cbtn" id="abPlayA2" type="button">▶ 再放 A 面</button>' +
        '<button class="cbtn" id="abPlayB2" type="button">▶ 再放 B 面</button>' +
        '<button class="cbtn warm" id="abNext" type="button">✔ 收录 · 进入广告</button>';
      $("abPlayA2").onclick = function () { play("a"); };
      $("abPlayB2").onclick = function () { play("b"); };
      $("abNext").onclick = function () {
        if (LIVE.doneEpoch === ep) return;
        showDone(ep, "声轨校对 " + hits + "/3 条差异" + (fp ? " · 误标 " + fp + " 条" : " · 零误标"));
      };
    };
  }



  function closeOv() { $("overlay").classList.remove("is-open"); }
  function liveOff() { stopSpeak(); LIVE.replay = null; }
  function goHome() {
    liveOff();
    setOnAir(false);
    $("btnStop").hidden = true;
    LIVE.on = false;
    refreshHome();
    renderAchCount();
    show("s-home");
  }

  /* =============================================================
     节目一：连线对谈（先听后看）
     ============================================================= */
  function showCall() {
    var call = LIVE.forced || pickFresh(CALLS, "call");
    LIVE.cur = call; LIVE.curKey = "call";     // 指定条目也登记，续播与复盘才对得上
    var ep = LIVE.epoch;
    var turnIdx = 0, right = 0, asked = 0, flushR = 0, flushA = 0, chat, picks = [];
    $("progTitle").textContent = "☎️ " + call.topic;
    $("progSub").textContent = call.who + " 在线 · 只听声音，听完再挑回应";

    $("progBody").innerHTML = '<div class="chat" id="chat"></div>' +
      '<div class="choices-head"><span id="chHead">你的回应</span><button id="replayLine">🔊 再听一遍</button></div>' +
      '<div class="choices" id="choices"></div>';
    chat = $("chat");
    var note = document.createElement("div");
    note.className = "bub caller muted";
    note.innerHTML = '<span class="who">导播</span>' + esc(call.who + " 已接通，线路给你了。");
    chat.appendChild(note);

    $("replayLine").onclick = function () { if (LIVE.replay) LIVE.replay(); };

    function scrollChat() { chat.scrollTop = chat.scrollHeight; }

    function askTurn() {
      var t = call.turns[turnIdx];
      var d = document.createElement("div");
      d.className = "bub caller muted";
      d.id = "bub-" + turnIdx;
      d.innerHTML = '<span class="who">' + esc(call.who) + '</span>🎧 正在说…<span class="dots"><i></i><i></i><i></i></span>';
      chat.appendChild(d);
      scrollChat();
      LIVE.replay = function () { speak(t.line, { voice: "caller" }); };
      speak(t.line, { voice: "caller" });
      renderChoices(t, d);
    }

    function renderChoices(t, d) {
      var box = $("choices");
      box.classList.remove("locked");
      box.innerHTML = "";
      $("chHead").textContent = "听完他的问题，挑最得体的回应";
      var order = shuffle(t.opts.map(function (_, i) { return i; }));
      order.forEach(function (oi, slot) {
        var b = document.createElement("button");
        b.className = "choice";
        b.setAttribute("data-oi", oi);        // 与来信/快讯/校对保持一致：选项带原始序号，便于复盘与自测定位
        b.innerHTML = '<span class="k">' + "ABCD"[slot] + "</span>" + esc(t.opts[oi]);
        b.onclick = function () {
          box.classList.add("locked");
          var good = oi === t.ok;
          picks[turnIdx] = oi;                 // 复盘台记下这一轮你挑的回应
          // 揭晓原话
          d.classList.remove("muted");
          d.classList.add("reveal");
          d.innerHTML = '<span class="who">' + esc(call.who) + "</span>" + esc(t.line);
          scrollChat();
          var my = document.createElement("div");
          my.className = "bub host " + (good ? "good" : "bad");
          my.innerHTML = '<span class="pick-k">你 · ' + "ABCD"[slot] + "</span>" + esc(t.opts[oi]);
          chat.appendChild(my);
          if (!good) {
            var rb = document.createElement("div");
            rb.className = "bub host good";
            rb.innerHTML = '<span class="pick-k">更好的回应</span>' + esc(t.opts[t.ok]);
            chat.appendChild(rb);
          }
          scrollChat();
          asked++;
          if (good) { right++; gain(9); SFX.good(); addHeat(); hitCombo(); }
          else {
            LIVE.misses.push({ t: t.line, m: "更好的回应：" + t.opts[t.ok] });
            pushRequest({
              stem: "这是刚才那通电话里的一句。听完，挑最得体的回应：",
              key: t.line, say: t.line, src: t.line, voice: "caller",
              opts: t.opts, ok: t.ok, m: "更好的回应：" + t.opts[t.ok]
            });
            gain(-6); SFX.bad(); resetHeat();
            // 先把已答部分计入总账（断线时不丢分），right/asked 保持累计供结算文案用
            LIVE.right += right - flushR; LIVE.asked += asked - flushA; flushR = right; flushA = asked;
            if (loseSignal(1)) return;
          }
          checkAch();
          // 换节目/重开档时气泡可能已被清空，找不到就跳过标记，别让整个判定中断
          var bub = $("bub-" + turnIdx);
          if (bub) bub.classList.add(good ? "ok" : "no");
          playPick(t, oi, good);
        };
        box.appendChild(b);
      });
      scrollChat();
    }

    function playPick(t, oi, good) {
      var rd = null;
      function showReact() {
        if (!rd) {
          rd = document.createElement("div");
          rd.className = "bub caller";
          rd.innerHTML = '<span class="who">' + esc(call.who) + "</span>" + esc(t.react);
          chat.appendChild(rd); scrollChat();
        }
      }
      LIVE.replay = function () { playPick(t, oi, good); };
      speak(t.opts[oi], { voice: "host", onend: function () {
        showReact();
        LIVE.replay = function () { speak(t.react, { voice: "caller", onend: advance }); };
        speak(t.react, { voice: "caller", onend: advance });
      }});
    }
    function advance() {
      turnIdx++;
      // 试听档一题即收：答完一轮就结算，别让新用户干等后面的收听段
      var turnsN = LIVE.taste ? 1 : call.turns.length;
      if (turnIdx < turnsN) askTurn();
      else {
        LIVE.right += right - flushR; LIVE.asked += asked - flushA;
        if (right === turnsN) markPerfect();
        var prose = right === turnsN ? "全程零尬点，这通电话能进台庆合集。"
          : right >= turnsN - 1 ? "只尬了一下，听众原谅了你。"
          : "电话那头已经想挂了——下次先听懂他到底在说什么。";
        showDone(ep, "对谈 " + right + "/" + turnsN + " 轮得体 · " + prose);
        saveRecap({ k: "call", title: call.topic, who: call.who,
                    turns: call.turns.slice(0, turnsN).map(function (t) {
                      return { line: t.line, opts: t.opts.slice(), ok: t.ok, react: t.react };
                    }),
                    picks: picks.slice(0, turnsN), hit: right, asked: turnsN });
      }
    }
    askTurn();
  }

  /* =============================================================
     节目二：滚动快讯（听原声 + 填空）
     ============================================================= */
  function showNews() {
    var item = LIVE.forced || pickFresh(NEWS, "news");
    LIVE.cur = item; LIVE.curKey = "news";     // 指定条目也要登记，否则存档续播会换题
    var ep = LIVE.epoch;
    var bank = shuffle(item.answers.concat(item.extra));
    var filled = item.answers.map(function () { return ""; });
    var submitted = false;
    $("progTitle").textContent = "📡 " + item.head;
    $("progSub").textContent = "先听原声，再把挖掉的词填回去";

    $("ctrRow").innerHTML =
      '<button class="cbtn warm" id="btnPlayN">▶ 听原声</button>' +
      '<button class="cbtn" id="btnSlowN">🐢 慢速</button>' +
      '<button class="cbtn" id="btnSubmitN" disabled>✓ 播出去</button>';
    renderScript(); renderBank();

    function fullText() {
      var i = -1;
      return item.text.replace(/@@/g, function () { return item.answers[++i]; });
    }
    function play(rate) {
      LIVE.replay = function () { play(rate); };
      speak(fullText(), { voice: "news", rate: rate });
    }
    $("btnPlayN").onclick = function () { play(0.95); };
    $("btnSlowN").onclick = function () { play(0.7); };
    $("btnSubmitN").onclick = submit;

    function renderScript() {
      var parts = item.text.split("@@");
      var html = parts[0];
      item.answers.forEach(function (_, i) {
        html += '<button class="blank' + (filled[i] ? " filled" : "") + '" data-i="' + i + '">' +
          (filled[i] ? esc(filled[i]) : "＿＿＿＿") + "</button>" + parts[i + 1];
      });
      $("progBody").innerHTML = '<div class="script">' + html + "</div>";
      $("progBody").querySelectorAll(".blank").forEach(function (b) {
        b.onclick = function () {
          if (submitted) return;
          var i = +b.dataset.i;
          if (filled[i]) { filled[i] = ""; renderScript(); renderBank(); check(); }
        };
      });
    }
    function renderBank() {
      var div = document.createElement("div");
      div.className = "bank"; div.id = "bank";
      bank.forEach(function (w) {
        var used = filled.indexOf(w) >= 0;
        var b = document.createElement("button");
        b.className = "tile" + (used ? " used" : "");
        b.textContent = w;
        b.onclick = function () {
          if (submitted) return;
          var slot = filled.indexOf("");
          if (slot < 0) return;
          filled[slot] = w; renderScript(); renderBank(); check();
        };
        div.appendChild(b);
      });
      var old = $("bank"); if (old) old.remove();
      $("progBody").appendChild(div);
    }
    function check() { $("btnSubmitN").disabled = filled.indexOf("") >= 0; }
    function submit() {
      submitted = true;
      var hit = 0;
      item.answers.forEach(function (ans, i) {
        var b = $("progBody").querySelector('.blank[data-i="' + i + '"]');
        if (norm(filled[i]) === norm(ans)) { b.classList.add("right"); b.textContent = ans; hit++; }
        else { b.classList.add("wrongmark"); b.textContent = filled[i] + " → " + ans; }
      });
      LIVE.right += hit; LIVE.asked += item.answers.length;
      gain(hit * 8 - (item.answers.length - hit) * 4);
      if (hit === item.answers.length) { SFX.good(); addHeat(); hitCombo(); markPerfect(); }
      else { SFX.bad(); resetHeat(); }
      checkAch();
      $("btnSubmitN").disabled = true;
      var lost = item.answers.length - hit;
      var prose = hit === item.answers.length ? "一个词都没漏，教科书级的新闻听力。"
        : hit >= item.answers.length - 1 ? "只擦掉一个词，导播很满意。"
        : "有几个词被杂音吃掉了，回去精听一遍。";
      if (hit < item.answers.length) {
        item.answers.forEach(function (ans, i) {
          if (norm(filled[i]) === norm(ans)) return;
          LIVE.misses.push({ t: ans, m: "原句：" + contextOf(i) });
          var wrongs = item.answers.filter(function (x) { return norm(x) !== norm(ans); });
          var guard = 0;
          while (wrongs.length < 3 && guard++ < 40) {
            var w = pick(DECK)[0];
            if (norm(w) !== norm(ans) && wrongs.indexOf(w) < 0) wrongs.push(w);
          }
          pushRequest({
            stem: "刚才那条快讯里，被杂音吃掉的是哪个词？",
            key: "news|" + ans + "|" + contextOf(i),
              say: contextOf(i).replace("____", ans),
              src: contextOf(i).replace("____", ans),
              voice: "news",
            opts: [ans].concat(wrongs.slice(0, 3)), ok: 0,
            m: "原句：" + contextOf(i)
          });
        });
      }
      setTimeout(function () {
        if (lost && loseSignal(lost)) return;      // 信号断了 → 直接收摊
        showDone(ep, "快讯 " + hit + "/" + item.answers.length + " 词 · " + prose);
      }, 1400);
      // 复盘台留底：原稿 + 你填的 + 正解，随时能回来对着原文精听
      saveRecap({ k: "news", title: item.head, text: item.text, answers: item.answers.slice(),
                  mine: filled.slice(), hit: hit, asked: item.answers.length });
    }
    function contextOf(i) {
      var parts = item.text.split("@@");
      var prev = parts[i].trim().split(" ").slice(-6).join(" ");
      var next = parts[i + 1].trim().split(" ").slice(0, 5).join(" ");
      return "… " + prev + " ____ " + next + " …";
    }
    play(0.95);
  }

  /* =============================================================
     节目三：深夜来信（听信 + 4 题）
     ============================================================= */
  function showLetter() {
    var item = LIVE.forced || pickFresh(LETTERS, "letter");
    LIVE.cur = item; LIVE.curKey = "letter";   // 同上：指定条目也登记
    var ep = LIVE.epoch;
    var qi = 0, right = 0, askedN = 0, flushR = 0, flushA = 0, srcOpen = false, picks = [];
    $("progTitle").textContent = "✉️ " + item.title;
    $("progSub").textContent = "听完整封信，再回答 " + item.qs.length + " 道理解题";
    $("ctrRow").innerHTML =
      '<button class="cbtn warm" id="btnPlayL">▶ 听信</button>' +
      '<button class="cbtn" id="btnSlowL">🐢 慢速</button>' +
      '<button class="cbtn" id="btnSrcL">📄 原文</button>';
    function play(rate) {
      LIVE.replay = function () { play(rate); };
      speak(item.text, { voice: "letter", rate: rate });
    }
    $("btnPlayL").onclick = function () { play(0.95); };
    $("btnSlowL").onclick = function () { play(0.7); };
    $("btnSrcL").onclick = function () {
      srcOpen = !srcOpen;
      $("btnSrcL").textContent = srcOpen ? "📄 收起原文" : "📄 原文";
      var el = $("letSrc");
      if (el) {
        el.classList.toggle("on", srcOpen);
        if (srcOpen) el.scrollTop = 0;
      }
    };
    askQ(); play(0.95);

    function askQ() {
      $("feedback").hidden = true; $("feedback").innerHTML = "";
      boothClearFlash();
      var q = item.qs[qi];
      var order = shuffle(q.opts.map(function (_, i) { return i; }));
      LIVE.lastQ = { ok: q.ok, order: order, qi: qi, n: item.qs.length };   // 自测用：当前题的正确项与打乱顺序
      var html = '<div class="rq-src' + (srcOpen ? " on" : "") + '" id="letSrc">' + esc(item.text) + "</div>";
      html += '<div class="script" style="margin-top:9px"><b style="color:var(--am)">Q' + (qi + 1) + ".</b> " + esc(q.q) + "</div>";
      html += '<div class="choices" id="lq" style="margin-top:9px">';
      order.forEach(function (oi, slot) {
        html += '<button class="choice" data-oi="' + oi + '"><span class="k">' + "ABCD"[slot] + "</span>" + esc(q.opts[oi]) + "</button>";
      });
      html += "</div>";
      $("progBody").innerHTML = html;
      $("progBody").querySelectorAll(".choice").forEach(function (b) {
        b.onclick = function () {
          var oi = +b.dataset.oi, good = oi === q.ok;
          picks[qi] = oi;                     // 复盘台记下这一题你挑的选项
          askedN++;
          b.classList.add(good ? "right" : "wrong");
          if (!good) {
            var rl = $("progBody").querySelectorAll(".choice")[order.indexOf(q.ok)];
            if (rl) rl.classList.add("right");
          }
          var cbx = $("progBody").querySelectorAll(".choices")[0];
          if (cbx) cbx.classList.add("locked");
          // 反馈落在直播区：稿纸上的文字 + 直播台一闪
          var fb = $("feedback");
          fb.hidden = false;
          fb.innerHTML = good
            ? '<span class="ok">✔ 答对了，信号稳住。</span>'
            : '<span class="no">✘ 掉一格信号</span> <span class="m">正解：' + esc(q.opts[q.ok]) + "</span>";
          if (!good) fbAttachHint(fb, item.text);   // 答错给一条台阶：原文 + 一句点拨
          boothFlash(good);
          if (good) { right++; gain(12); SFX.good(); addHeat(); hitCombo(); }
          else {
            LIVE.misses.push({ t: q.q, m: "正解：" + q.opts[q.ok] });
            pushRequest({ stem: q.q, say: item.text, src: item.text, voice: "letter", opts: q.opts, ok: q.ok, m: "正解：" + q.opts[q.ok] });
            gain(-6); SFX.bad(); resetHeat();
            // 先计入已答部分，断线时不丢分
            LIVE.right += right - flushR; LIVE.asked += askedN - flushA; flushR = right; flushA = askedN;
            if (loseSignal(1)) return;
          }
          checkAch();
          setTimeout(function () {
            qi++;
            if (qi < item.qs.length) askQ();
            else {
              LIVE.right += right - flushR; LIVE.asked += item.qs.length - flushA;
              if (right === item.qs.length) markPerfect();
              var nq = item.qs.length;
              var prose = right === nq ? "全中，这封信你听进了每个字。"
                : right >= nq - 1 ? "稳住了大意，细节再抠一抠。"
                : right * 2 >= nq ? "听出了一半，值得再听一遍。"
                : "这封信可能要重听一遍。";
              showDone(ep, "来信 " + right + "/" + item.qs.length + " 题 · " + prose);
              saveRecap({ k: "letter", title: item.title, text: item.text,
                          qs: item.qs.map(function (q) { return { q: q.q, opts: q.opts.slice(), ok: q.ok }; }),
                          picks: picks.slice(0, item.qs.length), hit: right, asked: item.qs.length });
            }
          }, good ? 1100 : 2600);
        };
      });
    }
  }

  /* =============================================================
     热耳插播（随时开启）
     ============================================================= */
  var W = null, warmHandler = null;
  // 热耳词池：洗完放 store，一个轮回不重复
  function warmWord() {
    // 生词模式：先取今天到期的，取完再用未掌握的，最后才退回练习词库
    if (W && W.bank) {
      var due = dueWords();
      var src = due;
      if (!src.length) {
        src = [];
        for (var j = 0; j < store.words.length; j++) if ((store.words[j].box || 1) < 4) src.push(store.words[j]);
      }
      if (!src.length) { W.bank = false; }
      else {
        var it = src[Math.floor(Math.random() * src.length)];
        W.bankItem = it;
        return [it.w, it.pos || "", it.mean || "", it.ipa || ""];
      }
    }
    W.bankItem = null;
    if (!store.warmPool || !store.warmPool.length) {
      store.warmPool = shuffle(DECK.map(function (_, i) { return i; }));
      save();
    }
    var idx = store.warmPool.shift();
    save();
    return DECK[idx];
  }
  function openWarm() {
    if (W) return;
    ac();
    W = { mode: "dict", asked: 0, right: 0, cur: null, answered: false, bank: false, bankItem: null };
    LIVE.inWarm = true;
    stopSpeak();
    $("warmSheet").classList.add("on");
    $("wFeedback").hidden = true; $("wFeedback").innerHTML = "";
    $("warmFoot").innerHTML = '<button class="cbtn warm" id="warmBank"></button>' +
      '<button class="cbtn" id="warmEnd">收操</button>';
    $("warmEnd").onclick = function () { closeWarm(true); };
    $("warmBank").onclick = function () {
      if (!store.words.length) { toast("📒 生词本还是空的——播音时点词记几个再来"); return; }
      W.bank = !W.bank;
      W.asked = 0; W.right = 0;
      toast(W.bank ? "📒 切到生词模式：只听你记过的词" : "🎧 回到 " + DECK.length + " 词随机练习");
      warmNext();
    };
    if (hasTTS) pickVoices();
    var dueN = dueWords().length;
    // 今晚有到期词，就先把它们还掉；没有才练新词
    if (dueN) W.bank = true;
    renderWarmHit();
    warmNext();
    if (warmHandler) document.removeEventListener("keydown", warmHandler);
    warmHandler = warmKeys;
    document.addEventListener("keydown", warmHandler);
  }
  function renderWarmHit() {
    if (!W) return;
    var src = W.bank ? "📒 生词 " + store.words.length + " 词" : "🎧 " + DECK.length + " 词";
    $("warmHit").textContent = src + " · 第 " + W.asked + " 题 · 对 " + W.right;
    var btn = $("warmBank");
    if (btn) btn.textContent = W.bank ? "🎧 练新词" : "📒 复习生词 (" + dueWords().length + ")";
  }
  function closeWarm(byUser) {
    $("warmSheet").classList.remove("on");
    document.removeEventListener("keydown", warmHandler);
    warmHandler = null;
    if (W && W.asked) {
      store.listeners = Math.max(0, store.listeners + Math.round(W.right * 1.5));
      save(); updateAud(); refreshHome();
    }
    checkAch();
    W = null;
    LIVE.inWarm = false;
    if (byUser && LIVE.on && LIVE.replay) setTimeout(function () { if (LIVE.on && !LIVE.inWarm && LIVE.replay) LIVE.replay(); }, 260);
  }
  function warmKeys(e) {
    if (!W) return;
    if (W.answered) {
      if ((e.key === "Enter" || e.key === " ") && (!e.target.closest("button") || $("wFeedback").contains(e.target))) { e.preventDefault(); if (!e.repeat) warmNext(); }
      return;
    }
    if (W.mode === 1) {
      var i = "1234".indexOf(e.key);
      if (i >= 0) { var b = $("warmBody").querySelectorAll(".choice")[i]; if (b) b.click(); }
    }
  }
  function warmNext() {
    if (!W) return;
    W.answered = false;
    var fb = $("wFeedback"); fb.hidden = true; fb.innerHTML = "";
    var w = warmWord();
    W.mode = W.asked % 2;
    if (W.bank) {
      // 听力词汇的核心是"音 → 义"直接反射，所以生词模式以辨义为主、听写为辅
      W.mode = (W.asked % 3 === 2) ? 0 : 1;
      if (!w[2]) W.mode = 0;             // 没收录释义的词只能听写
    }
    if (W.mode === 0) W.cur = { word: w[0], ipa: w[3], meaning: w[2], pos: w[1] };
    else {
      var wrongs = [];
      var pool = shuffle(DECK);
      for (var j = 0; j < pool.length && wrongs.length < 3; j++) {
        var meaning = pool[j][2];
        if (pool[j][0] !== w[0] && meaning && meaning !== w[2] && wrongs.indexOf(meaning) < 0) wrongs.push(meaning);
      }
      var opts = shuffle([w[2]].concat(wrongs));
      W.cur = { word: w[0], ipa: w[3], meaning: w[2], opts: opts, ok: opts.indexOf(w[2]) };
    }
    W.asked++;
    if (W.mode === 0) {
      $("warmBody").innerHTML =
        '<div class="warm-stage">' +
        '<span style="font-size:11.5px;color:var(--faint);letter-spacing:.26em">听 · 写</span>' +
        '<button class="big-speak" id="wSpk">🔊</button>' +
        '<div class="ansrow"><input id="wAns" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="听到什么敲什么"><button class="go" id="wGo">写完</button></div>' +
        "</div>";
      $("wGo").onclick = warmSubmit;
      $("wAns").addEventListener("keydown", function (e) { if (e.key === "Enter") { e.stopPropagation(); warmSubmit(); } });
      $("wAns").focus();
    } else {
      var html = '<div class="warm-stage">' +
        '<span style="font-size:11.5px;color:var(--faint);letter-spacing:.26em">听 · 选义（1-4 键）</span>' +
        '<button class="big-speak" id="wSpk">🔊</button><div class="opts2">';
      W.cur.opts.forEach(function (m, i) {
        html += '<button class="choice" data-i="' + i + '"><span class="k">' + "ABCD"[i] + "</span>" + esc(m) + "</button>";
      });
      html += "</div></div>";
      $("warmBody").innerHTML = html;
      $("warmBody").querySelectorAll(".choice").forEach(function (b) {
        b.onclick = function () { warmPick(+b.dataset.i); };
      });
    }
    $("wSpk").onclick = function () { warmSay(0.95); };
    warmSay(0.95);
    renderWarmHit();
  }
  function warmSay(rate) {
    if (!W || !W.cur) return;
    speak(W.cur.word, { voice: "word", rate: rate });
  }
  function warmNextBtn() {
    var b = document.createElement("button");
    b.className = "cbtn warm";
    b.textContent = "下一题 → (Enter)";
    b.style.marginLeft = "10px";
    b.onclick = warmNext;
    $("wFeedback").appendChild(b);
    b.focus();
  }
  function warmSubmit() {
    if (!W || W.answered) return;
    var val = norm($("wAns").value);
    if (!val) return;
    W.answered = true;
    $("wAns").disabled = true;
    var fb = $("wFeedback"); fb.hidden = false;
    if (val === norm(W.cur.word)) {
      W.right++; store.stats.warmRight++; SFX.good();
      if (W.bank && W.bankItem) reviewWord(W.bankItem, true);
      fb.innerHTML = '<span class="ok">✔</span> <span class="m">' + esc(W.cur.word) + '</span> <span class="d">' + esc(W.cur.ipa) + " · " + esc(W.cur.pos) + " " + esc(W.cur.meaning) + "</span>";
    } else {
      SFX.bad();
      if (W.bank && W.bankItem) reviewWord(W.bankItem, false);
      fb.innerHTML = '<span class="no">✘ 正解：</span><span class="m">' + esc(W.cur.word) + '</span> <span class="d">' + esc(W.cur.ipa) + " · " + esc(W.cur.meaning) + "</span>";
      speak(W.cur.word, { voice: "word", rate: 0.7 });
    }
    warmNextBtn();
    renderWarmHit();
  }
  function warmPick(i) {
    if (!W || W.answered) return;
    W.answered = true;
    $("warmBody").querySelectorAll(".choice").forEach(function (b) {
      b.disabled = true;
      if (+b.dataset.i === W.cur.ok) b.classList.add("right");
      else if (+b.dataset.i === i) b.classList.add("wrong");
    });
    var good = i === W.cur.ok;
    var fb = $("wFeedback"); fb.hidden = false;
    if (good) { W.right++; store.stats.warmRight++; SFX.good(); if (W.bank && W.bankItem) reviewWord(W.bankItem, true); fb.innerHTML = '<span class="ok">✔</span> <span class="m">' + esc(W.cur.word) + "</span> = " + esc(W.cur.meaning) + ' <span class="d">' + esc(W.cur.ipa) + "</span>"; }
    else { SFX.bad(); if (W.bank && W.bankItem) reviewWord(W.bankItem, false); fb.innerHTML = '<span class="no">✘</span> <span class="m">' + esc(W.cur.word) + "</span> = " + esc(W.cur.meaning) + ' <span class="d">' + esc(W.cur.ipa) + "</span>"; speak(W.cur.word, { voice: "word", rate: 0.7 }); }
    warmNextBtn();
    renderWarmHit();
  }

  /* =============================================================
     生词本 · 取词即记
     记录原则取精听笔记法：只记听到的那个义项 + 它出现的那半句 + 当时误判在哪里
     不抄整句、不堆几十个，一条十秒内记完
     ============================================================= */
  var WORD_CAP = 600;
  // 词库反查表：按当前词库建一次索引，点词能直接带出音标与释义
  var DECK_INDEX = (function () {
    var m = Object.create(null);
    for (var i = 0; i < DECK.length; i++) {
      var k = String(DECK[i][0]).toLowerCase();
      if (!m[k]) m[k] = { w: DECK[i][0], pos: DECK[i][1], mean: DECK[i][2], ipa: DECK[i][3] };
    }
    return m;
  })();
  // 词库外的补充释义：只补题库里实际当答案/干扰项出现的词，不动 240 词的练习池
  [["launch", "v./n.", "发起；推出；发射", "lɔːntʃ"],
   ["estimated", "adj.", "估计的；预计的", "ˈestɪmeɪtɪd"],
   ["safety", "n.", "安全；安全性", "ˈseɪfti"],
   ["permanent", "adj.", "永久的；长期的", "ˈpɜːmənənt"],
   ["postpone", "v.", "推迟；延期", "pəˈspoʊn"],
   ["generous", "adj.", "慷慨的；大方的", "ˈdʒenərəs"]].forEach(function (g) {
    var k = g[0];
    if (!DECK_INDEX[k]) DECK_INDEX[k] = { w: k, pos: g[1], mean: g[2], ipa: g[3], gloss: true };
  });
  var BOX_GAP = [1, 3, 7];          // Leitner 三箱间隔（天）：箱1每天、箱2三天、箱3一周
  var BOX_LABEL = ["", "待记", "熟悉", "稳固", "已掌握"];

  function shiftDay(n) { var d = new Date(); d.setDate(d.getDate() + n); return dstr(d); }
  function dueNow(it) { return (it.box || 1) < 4 && (it.due || "") <= todayStr(); }
  function dueWords() {
    var out = [];
    for (var i = 0; i < store.words.length; i++) if (dueNow(store.words[i])) out.push(store.words[i]);
    return out;
  }
  function findWord(tok) {
    var k = String(tok || "").toLowerCase();
    for (var i = 0; i < store.words.length; i++) if (store.words[i].k === k || store.words[i].w.toLowerCase() === k) return store.words[i];
    return null;
  }
  // 词形兜底：is/are/ed/ing/ly 之类，尽量查到原形义项
  function lookupWord(tok) {
    var k = String(tok || "").toLowerCase().replace(/^[^a-z]+|[^a-z'-]+$/g, "");
    if (!k) return null;
    var hit = DECK_INDEX[k];
    if (hit) return { w: k, pos: hit.pos, mean: hit.mean, ipa: hit.ipa, known: true };
    var bases = [];
    if (/ies$/.test(k)) bases.push(k.replace(/ies$/, "y"));
    if (/es$/.test(k)) bases.push(k.slice(0, -2));
    if (/s$/.test(k)) bases.push(k.slice(0, -1));
    if (/ed$/.test(k)) { bases.push(k.slice(0, -2)); bases.push(k.slice(0, -1)); }
    if (/ing$/.test(k)) { bases.push(k.slice(0, -3)); bases.push(k.slice(0, -3) + "e"); }
    if (/ly$/.test(k)) bases.push(k.slice(0, -2));
    for (var i = 0; i < bases.length; i++) {
      var b = DECK_INDEX[bases[i]];
      if (b) return { w: k, pos: b.pos, mean: b.mean, ipa: b.ipa, known: true };
    }
    return { w: k, pos: "", mean: "", ipa: "", known: false };
  }
  function addWord(tok, ctx, note, err) {
    var info = lookupWord(tok);
    if (!info || !info.w) return null;
    var k = info.w.toLowerCase();
    var old = findWord(k);
    if (old) {
      if (ctx && !old.ctx) old.ctx = ctx;
      if (note && !old.note) old.note = note;
      if (err) old.err = err;
      save(); toast("📒「" + old.w + "」已经在生词本里了");
      return old;
    }
    var it = { w: info.w, k: k, pos: info.pos, mean: info.mean, ipa: info.ipa,
               ctx: ctx || "", note: note || "", err: err || "",
               box: 1, due: shiftDay(BOX_GAP[0]), ts: todayStr(), seen: 0, hit: 0 };
    store.words.unshift(it);
    while (store.words.length > WORD_CAP) store.words.pop();
    store.stats.wordsAdded = (store.stats.wordsAdded || 0) + 1;
    save(); renderScrib(); SFX.tick();
    toast("📒 记下「" + info.w + "」· 明天复查");
    return it;
  }
  function removeWord(k) {
    for (var i = 0; i < store.words.length; i++) {
      if (store.words[i].k === k) { store.words.splice(i, 1); save(); return true; }
    }
    return false;
  }
  // 答对升一箱、答错回第一箱（严格：半对算错），和 Leitner 一致
  function reviewWord(it, good) {
    if (!it) return;
    it.seen = (it.seen || 0) + 1;
    if (good) {
      it.hit = (it.hit || 0) + 1;
      it.box = Math.min(4, (it.box || 1) + 1);
    } else {
      it.box = 1;                      // 答错全部退回第一箱，重来
    }
    var gapIdx = Math.min(BOX_GAP.length - 1, Math.max(0, (it.box || 1) - 1));
    it.due = shiftDay(it.box >= 4 ? 999 : BOX_GAP[gapIdx]);
    save();
  }
  function renderScrib() {
    var n = store.words.length, due = dueWords().length;
    var a = $("scribCount"); if (a) a.textContent = n ? "(" + n + ")" : "";
    var b = $("wbCount");
    if (b) b.textContent = n ? (due ? "· " + due + " 待复习" : "(" + n + ")") : "";
    var pk = $("btnPk");
    if (pk) {
      var today = store.pk && store.pk.d === todayStr();
      pk.textContent = "⚔ 今日对台" + (today ? (store.pk.win ? " ✓" : " ·") : "") +
        (store.pkStreak ? " · " + store.pkStreak + " 连胜" : "");
    }
  }

  /* ---------- 生词本面板 ---------- */
  function mkBtn(txt, fn, cls) {
    var b = document.createElement("button");
    b.className = cls || "cbtn";
    b.textContent = txt;
    b.onclick = fn;
    return b;
  }
  function wbItem(w) {
    var box = Math.min(4, w.box || 1);
    var d = document.createElement("div");
    d.className = "wb-item" + (box >= 4 ? " mastered" : "");
    var html = '<div class="wb-top"><span class="wb-w">' + esc(w.w) + "</span>" +
      '<span class="wb-ipa">' + (w.ipa ? "/" + esc(w.ipa) + "/" : "") + "</span>" +
      '<span class="wb-box' + (box >= 2 ? " b" + box : "") + '">第 ' + box + " 箱 · " + BOX_LABEL[box] + "</span></div>" +
      '<div class="wb-m">' + (w.mean ? "<em>" + esc(w.pos) + "</em>" + esc(w.mean)
        : '<span style="color:var(--faint)">词库未收录释义</span>') + "</div>";
    if (w.ctx) html += '<div class="wb-c">' + esc(w.ctx) + "</div>";
    if (w.err && ERR_LABEL[w.err]) html += '<div class="wb-e">误因 · ' + ERR_LABEL[w.err] + "</div>";
    if (w.note) html += '<div class="wb-note">✎ ' + esc(w.note) + "</div>";
    html += '<div class="wb-foot"><span class="wb-due">' +
      (box >= 4 ? "已掌握" : "下次 " + (w.due || "")) + "</span>" +
      '<span class="wb-act"><button data-a="say">🔊</button>' +
      '<button data-a="pass">' + (box >= 4 ? "重练" : "已掌握") + "</button>" +
      '<button data-a="del">删除</button></span></div>';
    d.innerHTML = html;
    d.querySelector('[data-a="say"]').onclick = function () { speak(w.w, { voice: "word", rate: 0.75 }); };
    d.querySelector('[data-a="pass"]').onclick = function () {
      if (box >= 4) { w.box = 1; w.due = shiftDay(BOX_GAP[0]); toast("↩「" + w.w + "」放回第一箱重练"); }
      else { w.box = 4; w.due = shiftDay(999); toast("✓「" + w.w + "」标记为已掌握"); }
      save(); renderWordBank(); renderScrib();
    };
    d.querySelector('[data-a="del"]').onclick = function () {
      removeWord(w.k); save(); renderWordBank(); renderScrib();
    };
    return d;
  }
  function renderWordBank() {
    var body = $("wbBody"), foot = $("wbFoot");
    var due = dueWords().length, mastered = 0;
    for (var i = 0; i < store.words.length; i++) if ((store.words[i].box || 1) >= 4) mastered++;
    $("wbHit").textContent = store.words.length + " 词 · 待复习 " + due + " · 已掌握 " + mastered;
    body.innerHTML = "";
    if (!store.words.length) {
      body.innerHTML = '<div class="wb-empty">生词本还是空的。<br>' +
        "播音时点正文里任意一个词，或按 N 键进入取词模式。<br>" +
        "只记「听到的那个义项 + 它出现的那半句」就够了，别抄整句。</div>";
    } else {
      // 搜索 + 误因筛选：词多了以后，按「我为什么没听出来」聚类复习最有效
      var bar = document.createElement("div");
      bar.className = "wb-bar";
      var cnt = {}, chips = '<span class="err-c' + (wbFilter === "all" ? " on" : "") + '" data-f="all">全部 ' + store.words.length + "</span>";
      store.words.forEach(function (w) { if (w.err) cnt[w.err] = (cnt[w.err] || 0) + 1; });
      WORD_ERR.forEach(function (p) {
        if (!cnt[p[0]]) return;
        chips += '<span class="err-c' + (wbFilter === p[0] ? " on" : "") + '" data-f="' + p[0] + '">' + p[1] + " " + cnt[p[0]] + "</span>";
      });
      bar.innerHTML = '<input class="wb-q" id="wbQ" placeholder="搜单词 / 释义 / 上下文…" value="' + esc(wbQuery) + '">' +
        '<div class="wb-fs">' + chips + "</div>";
      body.appendChild(bar);
      var q = $("wbQ");
      q.oninput = function () {
        wbQuery = q.value.trim();
        renderWordBank();
        var nq = $("wbQ");
        if (nq) { nq.focus(); try { nq.setSelectionRange(nq.value.length, nq.value.length); } catch (e) {} }
      };
      bar.querySelectorAll("[data-f]").forEach(function (c) {
        c.onclick = function () { wbFilter = c.getAttribute("data-f"); renderWordBank(); };
      });

      var ql = wbQuery.toLowerCase();
      var arr = store.words.filter(function (w) {
        if (wbFilter !== "all" && (w.err || "") !== wbFilter) return false;
        if (!ql) return true;
        return (w.w + " " + (w.pos || "") + " " + (w.mean || "") + " " + (w.ctx || "") + " " + (w.note || "")).toLowerCase().indexOf(ql) >= 0;
      });
      if (!arr.length) {
        body.insertAdjacentHTML("beforeend", '<div class="wb-empty">没有匹配的词。换个关键词，或点「全部」。</div>');
      } else {
        var list = document.createElement("div");
        list.className = "wb-list";
        arr.sort(function (a, b) {
          var ba = a.box || 1, bb = b.box || 1;
          if (ba !== bb) return ba - bb;                       // 越不熟越靠前
          return String(a.due || "").localeCompare(String(b.due || ""));
        }).forEach(function (w) { list.appendChild(wbItem(w)); });
        body.appendChild(list);
      }
    }
    foot.innerHTML = "";
    foot.appendChild(mkBtn("🎧 复习待复习", function () {
      $("wbSheet").classList.remove("on");
      openWarm();                       // 有到期词会自动进生词模式
      toast("📒 生词模式：辨义为主、听写为辅——先练「听到就是意思」");
    }, "cbtn warm"));
    foot.appendChild(mkBtn("📝 导出 Markdown", function () {
      downloadText("午夜电台生词本-" + todayStr() + ".md", wordsMarkdown(), "text/markdown;charset=utf-8");
    }, "cbtn warm"));
    foot.appendChild(mkBtn("📊 导出 CSV", function () {
      downloadText("午夜电台生词本-" + todayStr() + ".csv", wordsCsv(), "text/csv;charset=utf-8");
    }));
    foot.appendChild(mkBtn("📋 复制 Markdown", function () {
      copyText(wordsMarkdown());
    }));
    foot.appendChild(mkBtn("💾 导出整档", exportStore));
    foot.appendChild(mkBtn("📥 导入整档", importFlow));
    foot.appendChild(mkBtn("回到控制台", function () { $("wbSheet").classList.remove("on"); }));
  }
  function openWordBank() { renderWordBank(); $("wbSheet").classList.add("on"); }

  /* ---------- 对台挑战：日期当种子，同一天题目与对手对所有设备都一样 ---------- */
  var PK_NAMES = ["白鹭台", "月光台", "南岸之声", "旧港广播", "第七频率", "晨星电台"];
  var PK = null;
  function pkRand(seed) {                       // xorshift32：同种子同序列
    var s = seed >>> 0;
    return function () { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296; };
  }
  function pkPlan() {
    var rnd = pkRand(parseInt(todayStr().replace(/-/g, ""), 10) || 20260101);
    var pool = [];
    CALLS.forEach(function (c) {
      c.turns.forEach(function (t) { pool.push({ say: t.line, voice: "caller", opts: t.opts, ok: t.ok }); });
    });
    for (var i = pool.length - 1; i > 0; i--) {
      var j = Math.floor(rnd() * (i + 1)), tmp = pool[i]; pool[i] = pool[j]; pool[j] = tmp;
    }
    var qs = pool.slice(0, 3);
    var opp = qs.map(function () { return rnd() < 0.62 ? 1 : 0; });   // 对手实力固定，按种子定
    return { d: todayStr(), qs: qs, name: PK_NAMES[Math.floor(rnd() * PK_NAMES.length)], opp: opp };
  }
  function openPk() {
    var plan = pkPlan();
    var done = store.pk && store.pk.d === plan.d ? store.pk : null;
    PK = { plan: plan, i: 0, my: [], locked: false, done: done };
    renderPk();
    $("pkSheet").classList.add("on");
  }
  function renderPk() {
    var body = $("pkBody"), foot = $("pkFoot"), hit = $("pkHit"), p = PK.plan;
    hit.textContent = "对手：" + p.name + " · " + p.d;
    body.innerHTML = ""; foot.innerHTML = "";
    if (PK.i < 3 && !PK.done) {
      var q = p.qs[PK.i];
      body.innerHTML = '<div class="pk-meta">第 ' + (PK.i + 1) + " / 3 题 · 对手 " + esc(p.name) + " 正在连线上</div>" +
        '<div class="pk-row"><button class="wc-say" id="pkPlay">🔊 再听一遍</button>' +
        '<span class="pk-meta" style="margin:0">先听，再挑最得体的回应</span></div>' +
        '<div class="pk-opts">' + q.opts.map(function (o, idx) {
          return '<button class="pk-opt" data-i="' + idx + '">' + "ABCD"[idx] + " · " + esc(o) + "</button>";
        }).join("") + "</div>";
      $("pkPlay").onclick = function () { speak(q.say, { voice: q.voice }); };
      speak(q.say, { voice: q.voice });
      body.querySelectorAll(".pk-opt").forEach(function (b) {
        b.onclick = function () {
          if (PK.locked) return;
          PK.locked = true;
          var oi = +b.getAttribute("data-i"), good = oi === q.ok;
          b.classList.add(good ? "right" : "wrong");
          if (!good) body.querySelectorAll(".pk-opt")[q.ok].classList.add("right");
          PK.my.push(good ? 1 : 0);
          SFX[good ? "good" : "bad"]();
          if (good) hitCombo(); else resetHeat();          // 与直播同一套连击/热度口径
          body.insertAdjacentHTML("beforeend", '<div class="pk-sent">' + esc(q.say) + "</div>");
          setTimeout(function () {
            PK.i++; PK.locked = false;
            if (PK.i >= 3) finishPk(); else renderPk();
          }, 1500);
        };
      });
      foot.appendChild(mkBtn("退出对台", function () { $("pkSheet").classList.remove("on"); }));
      return;
    }
    finishPkView();
  }
  function finishPk() {
    var my = PK.my.reduce(function (a, b) { return a + b; }, 0);
    var op = PK.plan.opp.reduce(function (a, b) { return a + b; }, 0);
    var win = my > op;
    store.pk = { d: PK.plan.d, my: PK.my.slice(), opp: PK.plan.opp.slice(),
                 win: win, draw: my === op, name: PK.plan.name };
    store.pkStreak = win ? (store.pkStreak || 0) + 1 : 0;
    if (win) { store.sponsor += 40; gain(24); } else gain(-6);
    save(); renderScrib(); finishPkView();
  }
  function finishPkView() {
    var body = $("pkBody"), foot = $("pkFoot");
    var rec = PK.done || store.pk || PK.plan;
    var my = (rec.my || []).reduce(function (a, b) { return a + b; }, 0);
    var op = (rec.opp || []).reduce(function (a, b) { return a + b; }, 0);
    var tag = my > op ? "🏆 你赢了" : my === op ? "🤝 平手" : "😶 这局输了";
    body.innerHTML = '<div class="pk-score">' + my + " : " + op + "</div>" +
      '<div class="pk-meta" style="text-align:center">' + tag + " · 对手 " + esc(rec.name || PK.plan.name) +
      (store.pkStreak ? " · " + store.pkStreak + " 连胜" : "") + "</div>" +
      '<div class="pk-meta" style="text-align:center;margin-top:10px">明天同一时间换题，对手也会换。</div>';
    foot.innerHTML = "";
    foot.appendChild(mkBtn("🎧 拿错题去热耳", function () {
      $("pkSheet").classList.remove("on"); openWarm();
    }, "cbtn warm"));
    foot.appendChild(mkBtn("回到控制台", function () { $("pkSheet").classList.remove("on"); }));
  }
  $("btnPk").onclick = openPk;
  $("pkClose").onclick = function () { $("pkSheet").classList.remove("on"); };

  /* ---------- 导出：Markdown（可直接丢进 Obsidian）/ CSV（Excel 直开） ---------- */
  function mdCell(s) { return String(s == null ? "" : s).replace(/\|/g, "\\|").replace(/\r?\n/g, " "); }
  function wordsMarkdown() {
    var d = todayStr(), out = [];
    out.push("---");
    out.push("title: 午夜电台生词本");
    out.push('date: "' + d + '"');
    out.push("source: MIDNIGHT FM · 六级听力");
    out.push("words: " + store.words.length);
    out.push("tags: [english, cet6, 生词本]");
    out.push("---");
    out.push("");
    out.push("# 午夜电台 · 生词本");
    out.push("");
    out.push("导出 " + d + "，共 " + store.words.length + " 词。复习时遮住释义，先看那半句原文回忆。");
    out.push("");
    for (var bi = 1; bi <= 4; bi++) {
      var arr = [];
      for (var i = 0; i < store.words.length; i++) if (Math.min(4, store.words[i].box || 1) === bi) arr.push(store.words[i]);
      if (!arr.length) continue;
      out.push("## 第 " + bi + " 箱 · " + BOX_LABEL[bi] + "（" + arr.length + "）");
      out.push("");
      out.push("| 词 | 音标 | 词性 · 释义 | 原文半句 | 误因 | 下次复习 |");
      out.push("| --- | --- | --- | --- | --- | --- |");
      arr.forEach(function (w) {
        out.push("| " + mdCell(w.w) + " | " + (w.ipa ? "/" + mdCell(w.ipa) + "/" : "") + " | " +
          mdCell((w.pos ? w.pos + " " : "") + (w.mean || "—")) + " | " + mdCell(w.ctx || "—") + " | " +
          mdCell(w.err && ERR_LABEL[w.err] ? ERR_LABEL[w.err] : "—") + " | " +
          (bi >= 4 ? "—" : (w.due || "")) + " |");
      });
      out.push("");
    }
    return out.join("\n");
  }
  function csvCell(s) {
    s = String(s == null ? "" : s);
    return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }
  function wordsCsv() {
    var rows = [["词", "音标", "词性", "释义", "原文半句", "误因", "备注", "箱", "下次复习", "加入日期"]];
    store.words.forEach(function (w) {
      rows.push([w.w, w.ipa ? "/" + w.ipa + "/" : "", w.pos || "", w.mean || "", w.ctx || "",
        w.err && ERR_LABEL[w.err] ? ERR_LABEL[w.err] : "", w.note || "", Math.min(4, w.box || 1), (w.box || 1) >= 4 ? "" : (w.due || ""), w.ts || ""]);
    });
    // 前面加 BOM，Excel 打开中文才不会乱码
    return "\ufeff" + rows.map(function (r) { return r.map(csvCell).join(","); }).join("\r\n");
  }

  /* ---------- 整档导入导出：白名单校验，坏文件不许覆盖原档 ---------- */
  var STORE_SHAPE = {
    listeners: "number", streak: "number", lastDay: "string", plays: "number", best: "number",
    sponsor: "number", freq: "number", muted: "boolean", wx: "string", arc: "string",
    words: "array", queue: "array", hist: "array", plan: "array",
    ach: "object", stats: "object", upg: "object", pk: "object", daily: "object", night: "object"
  };
  function importStore(text) {
    var obj;
    try { obj = JSON.parse(text); } catch (e) { return "✘ 不是合法 JSON，原档没动"; }
    var data = obj && obj.data && typeof obj.data === "object" ? obj.data : obj;
    if (!data || typeof data !== "object") return "✘ 结构不对，原档没动";
    var applied = 0, skipped = 0;
    Object.keys(STORE_SHAPE).forEach(function (k) {
      if (!(k in data)) return;
      var v = data[k], t = STORE_SHAPE[k];
      var ok = t === "array" ? Array.isArray(v)
        : t === "object" ? (v && typeof v === "object" && !Array.isArray(v))
        : typeof v === t;
      if (ok) { store[k] = v; applied++; } else skipped++;
    });
    if (Array.isArray(data.words)) {
      store.words = data.words
        .filter(function (w) { return w && typeof w.w === "string" && w.w.length < 40; })
        .slice(0, WORD_CAP);
    }
    if (!applied) return "✘ 没有能识别的字段，原档没动";
    store.schema = 2;
    save();
    return "✓ 已导入 " + applied + " 项" + (skipped ? "（跳过 " + skipped + " 项格式不对）" : "");
  }
  function exportStore() {
    downloadText("午夜电台存档-" + todayStr() + ".json",
      JSON.stringify({ schema: 2, exported: todayStr(), data: store }, null, 2),
      "application/json;charset=utf-8");
  }
  function importFlow() {
    var inp = document.createElement("input");
    inp.type = "file";
    inp.accept = ".json,application/json";
    inp.onchange = function () {
      var f = inp.files && inp.files[0];
      if (!f) return;
      var rd = new FileReader();
      rd.onload = function () {
        var msg = importStore(String(rd.result || ""));
        toast(msg);
        if (msg.indexOf("✓") === 0) setTimeout(function () { location.reload(); }, 700);
      };
      rd.onerror = function () { toast("✘ 文件读不出来，原档没动"); };
      rd.readAsText(f);
    };
    inp.click();
  }
  function downloadText(name, text, mime) {    try {
      var blob = new Blob([text], { type: mime || "text/plain;charset=utf-8" });
      var url = URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.href = url; a.download = name; a.style.display = "none";
      document.body.appendChild(a); a.click();
      setTimeout(function () { if (a.parentNode) a.parentNode.removeChild(a); URL.revokeObjectURL(url); }, 500);
      toast("📥 已导出 " + name);
    } catch (e) { toast("导出失败，可先复制文本"); }
  }
  // 备用：浏览器拦下载时，直接复制文本（file:// 下 execCommand 仍可用）
  function copyText(text) {
    function fallback() {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed"; ta.style.left = "-9999px"; ta.style.top = "0";
      document.body.appendChild(ta);
      ta.select(); ta.setSelectionRange(0, ta.value.length);
      var ok = false;
      try { ok = document.execCommand("copy"); } catch (e) {}
      document.body.removeChild(ta);
      toast(ok ? "📋 已复制 Markdown 全文" : "复制失败，请改用导出");
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { toast("📋 已复制 Markdown 全文"); }, fallback);
    } else fallback();
  }
  $("btnWords").onclick = openWordBank;
  $("wbClose").onclick = function () { $("wbSheet").classList.remove("on"); };

  /* ---------- 取词：点原文里的词，弹词卡 ---------- */
  var wbQuery = "", wbFilter = "all";
  var wcWord = null, wcCtx = "";
  /* 误听归因：连读/弱读/失爆/同化是语音流变形，近音是音素混淆，生词是根本不认识，走神是注意力 */
  var WORD_ERR = [["link", "连读"], ["weak", "弱读"], ["stop", "失爆"], ["assim", "同化"],
                  ["pair", "近音"], ["new", "生词"], ["drift", "走神"]];
  var ERR_LABEL = {};
  WORD_ERR.forEach(function (p) { ERR_LABEL[p[0]] = p[1]; });
  var wcErrSel = "";
  function renderWcErr(cur) {
    wcErrSel = cur || "";
    var box = $("wcErr");
    if (!box) return;
    box.innerHTML = "";
    WORD_ERR.forEach(function (p) {
      var b = document.createElement("span");
      b.className = "err-c" + (wcErrSel === p[0] ? " on" : "");
      b.textContent = p[1];
      b.title = "我为什么没听出来";
      b.onclick = function (e) {
        e.stopPropagation();                       // 别让「点空白关卡片」把词卡关掉
        wcErrSel = wcErrSel === p[0] ? "" : p[0];
        renderWcErr(wcErrSel);
        var it = wcWord ? findWord(wcWord.w) : null;
        if (it) { it.err = wcErrSel; save(); renderWordBank(); }
      };
      box.appendChild(b);
    });
  }

  // 从点击坐标定位到具体单词（caretRangeFromPoint，比包 span 稳，不动渲染结构）
  function wordAtPoint(x, y) {
    var rng = null;
    if (document.caretRangeFromPoint) rng = document.caretRangeFromPoint(x, y);
    else if (document.caretPositionFromPoint) {
      var p = document.caretPositionFromPoint(x, y);
      if (p) { rng = document.createRange(); rng.setStart(p.offsetNode, p.offset); rng.collapse(true); }
    }
    if (!rng || !rng.startContainer || rng.startContainer.nodeType !== 3) return null;
    var text = rng.startContainer.data || "";
    var i = Math.min(rng.startOffset, text.length);
    var re = /[A-Za-z'-]/;
    if (i > 0 && !re.test(text.charAt(i)) && re.test(text.charAt(i - 1))) i--;
    if (i >= text.length || !re.test(text.charAt(i))) return null;
    var a = i, b = i;
    while (a > 0 && re.test(text.charAt(a - 1))) a--;
    while (b < text.length && re.test(text.charAt(b))) b++;
    var wd = text.slice(a, b).replace(/^-+|-+$/g, "");
    if (!/^[A-Za-z][A-Za-z'-]*$/.test(wd)) return null;
    return { word: wd, node: rng.startContainer };
  }
  // 上下文只取包含该词的一小段，够定位就行（精听笔记也只抄半句）
  function ctxAround(node, word) {
    var el = node.parentNode;
    var t = ((el && el.textContent) || "").replace(/\s+/g, " ").trim();
    var at = t.toLowerCase().indexOf(word.toLowerCase());
    if (at < 0) return t.slice(0, 110);
    var s = Math.max(0, at - 55), e = Math.min(t.length, at + word.length + 55);
    return (s > 0 ? "… " : "") + t.slice(s, e) + (e < t.length ? " …" : "");
  }
  function placeWCard(x, y) {
    var c = $("wcard");
    c.classList.add("on");
    var w = c.offsetWidth, h = c.offsetHeight;
    var left = Math.min(Math.max(8, x - w / 2), window.innerWidth - w - 8);
    var top = y - h - 16;
    if (top < 8) top = y + 20;
    if (top + h > window.innerHeight - 8) top = Math.max(8, window.innerHeight - h - 8);
    c.style.left = left + "px";
    c.style.top = top + "px";
  }
  function hideWCard() { $("wcard").classList.remove("on"); wcWord = null; wcCtx = ""; }
  function showWCard(word, ctx, x, y) {
    var info = lookupWord(word);
    if (!info) return;
    wcWord = info; wcCtx = ctx || "";
    $("wcW").textContent = info.w;
    $("wcIpa").textContent = info.ipa ? "/" + info.ipa + "/" : "";
    $("wcM").innerHTML = info.mean ? "<em>" + esc(info.pos) + "</em>" + esc(info.mean) : '<span style="color:var(--faint)">词库没收录这个词——先记下来，回头补释义</span>';
    $("wcCtx").textContent = wcCtx || "（没有取到上下文）";
    var it = findWord(info.w);
    renderWcErr(it ? (it.err || "") : "");        // 已收过的词带出上次选的误因
    var add = $("wcAdd");
    if (it) { add.textContent = "✓ 已在生词本 · 再点移出"; add.classList.add("done"); }
    else { add.textContent = "＋ 记进生词本"; add.classList.remove("done"); }
    $("wcExtra").textContent = it
      ? "第 " + (it.box || 1) + " 箱 · " + BOX_LABEL[Math.min(4, it.box || 1)] + " · 下次 " + (it.due || "")
      : "在生词本里，它会按 1 / 3 / 7 天回来找你。";
    placeWCard(x, y);
  }
  // 平时只有正文类容器认取词；进了记词模式，选项与填空块也认，好把这局的难词直接收走
  function pickableOf(el) {
    if (!el || !el.closest) return null;
    if (el.closest("input,textarea,select,a,.wcard")) return null;
    var picking = $("s-live").classList.contains("picking");
    if (el.closest(".choice,.tile,button")) return picking ? el.closest(".choice,.tile,button") : null;
    return el.closest(".script,.rq-src,.bub,.brk-line,.crisis-s,.story-p,.story-box");
  }
  // 触屏长按取词：按住 420ms 出词卡；移动超过 12px 或抬手即取消（不打断滚动）
  var lpTimer = 0, lpFrom = null;
  $("s-live").addEventListener("pointerdown", function (e) {
    if (e.pointerType === "mouse") return;            // 鼠标仍用单击取词
    var tx = e.clientX, ty = e.clientY, tgt = e.target;
    lpFrom = { x: tx, y: ty };
    lpTimer = setTimeout(function () {
      lpTimer = 0;
      if (!pickableOf(tgt)) return;
      var hit = wordAtPoint(tx, ty);
      if (!hit) return;
      showWCard(hit.word, ctxAround(hit.node, hit.word), tx, ty);
      if (navigator.vibrate) navigator.vibrate(12);   // 轻微确认，不强求
    }, 420);
  });
  $("s-live").addEventListener("pointermove", function (e) {
    if (!lpTimer || !lpFrom) return;
    if (Math.abs(e.clientX - lpFrom.x) > 12 || Math.abs(e.clientY - lpFrom.y) > 12) {
      clearTimeout(lpTimer); lpTimer = 0;
    }
  });
  ["pointerup", "pointercancel"].forEach(function (t) {
    $("s-live").addEventListener(t, function () { if (lpTimer) { clearTimeout(lpTimer); lpTimer = 0; } });
  });
  // 记词模式下，选项 / 填空块也该能取词：捕获阶段先吃掉这一下，别让它变成"选择了答案"
  $("s-live").addEventListener("click", function (e) {
    if (!$("s-live").classList.contains("picking")) return;
    var t = e.target;
    if (!t || !t.closest || !t.closest(".choice,.tile")) return;
    var hit = wordAtPoint(e.clientX, e.clientY);
    if (!hit) return;
    e.preventDefault();
    e.stopPropagation();
    showWCard(hit.word, ctxAround(hit.node, hit.word), e.clientX, e.clientY);
  }, true);
  $("s-live").addEventListener("click", function (e) {
    var box = pickableOf(e.target);
    if (!box) { hideWCard(); return; }
    var hit = wordAtPoint(e.clientX, e.clientY);
    if (!hit) { hideWCard(); return; }
    e.preventDefault();
    e.stopPropagation();          // 挡住 document 上「点空白关卡片」的监听，否则卡片刚弹就被关
    showWCard(hit.word, ctxAround(hit.node, hit.word), e.clientX, e.clientY);
  });
  $("wcClose").onclick = hideWCard;
  $("wcSay").onclick = function () { if (wcWord) { store.muted = false; audioEl.muted = false; renderMute(); speak(wcWord.w, { voice: "word", rate: 0.8 }); } };
  $("wcAdd").onclick = function () {
    if (!wcWord) return;
    var ex = findWord(wcWord.w);
    if (ex) {
      // 已经记过：这一下就是"取消收藏"，顺手把刚选的误因存下
      if (wcErrSel && ex.err !== wcErrSel) { ex.err = wcErrSel; save(); }
      removeWord(ex.k);
      renderScrib();
      renderWordBank();
      $("wcAdd").textContent = "＋ 记进生词本";
      $("wcAdd").classList.remove("done");
      $("wcExtra").textContent = "在生词本里，它会按 1 / 3 / 7 天回来找你。";
      toast("🗑 已从生词本移出「" + wcWord.w + "」");
      return;
    }
    addWord(wcWord.w, wcCtx, undefined, wcErrSel);
    $("wcAdd").textContent = "✓ 已在生词本 · 再点移出";
    $("wcAdd").classList.add("done");
    renderScrib();
  };
  // 点空白处 / 下播 / 换档时收起卡片
  document.addEventListener("click", function (e) {
    if (!$("wcard").classList.contains("on")) return;
    if (e.target.closest && e.target.closest("#wcard")) return;
    hideWCard();
  });

  /* ---------- 「记词」入口：把人引到可点的正文上 ---------- */
  function disarmPicking(silent) {
    var live = $("s-live");
    live.classList.remove("picking");
    Array.prototype.forEach.call(live.querySelectorAll(".pickable"), function (el) { el.classList.remove("pickable"); });
    clearTimeout(armPicking._t);
    armPicking._t = 0;
    hideWCard();
    if (!silent) toast("✍️ 记词已关闭");
  }
  function armPicking() {
    var live = $("s-live");
    // 再点一次「记词」＝退出记词模式，不用等 6 秒自己灭
    if (live.classList.contains("picking")) { disarmPicking(); return; }
    live.classList.add("picking");
    Array.prototype.forEach.call(live.querySelectorAll(".script,.rq-src,.bub,.brk-line,.crisis-s,.choice,.tile"), function (el) {
      el.classList.add("pickable");
    });
    toast("✍️ 点词记生词 · 选项也能点（再按记词关闭）");
    clearTimeout(armPicking._t);
    armPicking._t = setTimeout(function () { disarmPicking(true); }, 6000);
  }
  $("btnScrib").onclick = armPicking;
  // 操作键区的「重听」：统一走当前档的 LIVE.replay，没有音频就提示
  $("btnRep").onclick = function () {
    if (!LIVE.on) return;
    // 正在播这一句：这个键就是「快进」，直接跳到这段之后（试听档保持纯重听，别动实验口径）
    if (!LIVE.taste && speaking && skipSpeech()) return;
    if (LIVE.replay) LIVE.replay();
    else toast("这一档没有可重听的声音，先点正文里的播放键");
  };
  // N 键：直播中随时进入取词模式
  document.addEventListener("keydown", function (e) {
    if (!LIVE.on || LIVE.inWarm) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var tag = ((e.target && e.target.tagName) || "").toLowerCase();
    if (tag === "input" || tag === "textarea") return;
    if ((e.key || "").toLowerCase() !== "n") return;
    if (!$("s-live").classList.contains("is-active")) return;
    if ($("overlay").classList.contains("is-open") || $("curtain").classList.contains("on")) return;
    if (document.querySelector(".sheet.on")) return;
    e.preventDefault();
    armPicking();
  });
  renderScrib();

  /* =============================================================
     复盘台：每档留底，收档后还能对着原文精听
     ============================================================= */
  var RECAP_CAP = 12;
  var RC_LABEL = { news: "📡 快讯", letter: "✉️ 来信", call: "☎️ 对谈" };
  var RC_UNIT = { news: "词", letter: "题", call: "轮" };

  function saveRecap(r) {
    if (!r || !RC_LABEL[r.k]) return;
    r.ts = Date.now(); r.d = todayStr();
    store.recaps = store.recaps || [];
    var top = store.recaps[0];
    // 同一档重复结算（迟到的旧回调）不再存第二条
    if (top && top.k === r.k && top.title === r.title && (r.ts - (top.ts || 0)) < 6000) return;
    store.recaps.unshift(r);
    while (store.recaps.length > RECAP_CAP) store.recaps.pop();
    save(); renderRecapBadge();
  }
  function renderRecapBadge() {
    var el = $("rcCount");
    if (el) el.textContent = (store.recaps && store.recaps.length) ? "(" + store.recaps.length + ")" : "";
  }
  function rcFullText(r) {
    var i = -1;
    return r.text.replace(/@@/g, function () { return r.answers[++i]; });
  }
  function rcBtn(txt, fn, cls) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "rc-btn" + (cls ? " " + cls : "");
    b.textContent = txt; b.onclick = fn;
    return b;
  }
  function rcPlayAll(r, rate) {
    if (r.k === "news") speak(rcFullText(r), { voice: "news", rate: rate, raw: true });
    else if (r.k === "letter") speak(r.text, { voice: "letter", rate: rate, raw: true });
  }
  function rcSayWord(w, r) {
    var key = "word|" + String(w || "").toLowerCase();
    if (AMAP[key]) speak(w, { voice: "word", raw: true });
    else { toast("这个词没有单独配音，重听整段吧"); rcPlayAll(r, 0.95); }
  }
  function openRecap() { renderRecapList(); $("rcSheet").classList.add("on"); }

  function renderRecapList() {
    var body = $("rcBody"); if (!body) return;
    var n = (store.recaps || []).length;
    if ($("rcHit")) $("rcHit").textContent = n ? ("最近 " + n + " 档") : "";
    if (!n) {
      body.innerHTML = '<div class="rc-empty">还没有留底。<br>' +
        "播完一档快讯 / 来信 / 对谈，稿子会自动存到这里——" +
        "可以对着原文精听，把漏掉的词点进生词本。</div>";
      return;
    }
    body.innerHTML = "";
    var list = document.createElement("div");
    list.className = "rc-list";
    store.recaps.forEach(function (r, i) {
      var d = document.createElement("div");
      d.className = "rc-item"; d.setAttribute("role", "button"); d.setAttribute("tabindex", "0");
      d.innerHTML = '<div class="rc-k"><span>' + (RC_LABEL[r.k] || r.k) + '</span><span class="rc-d">' + esc(r.d || "") + "</span></div>" +
        '<div class="rc-t">' + esc(r.title || "") + "</div>" +
        '<div class="rc-m"><span>' + (r.hit || 0) + " / " + (r.asked || 0) + " " + (RC_UNIT[r.k] || "") + "</span>" +
        '<span class="rc-go">打开 ›</span></div>';
      d.onclick = function () { renderRecapDetail(i); };
      d.onkeydown = function (ev) {
        if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); renderRecapDetail(i); }
      };
      list.appendChild(d);
    });
    body.appendChild(list);
  }

  function renderRecapDetail(idx) {
    var r = store.recaps[idx];
    if (!r) { renderRecapList(); return; }
    var body = $("rcBody");
    body.innerHTML = "";
    var doc = document.createElement("div");
    doc.className = "rc-doc";

    var head = document.createElement("div");
    head.className = "rc-dhead";
    var back = rcBtn("‹ 返回列表", renderRecapList, "back");
    var tag = document.createElement("span");
    tag.className = "rc-dk";
    tag.textContent = (RC_LABEL[r.k] || "") + " · " + (r.hit || 0) + "/" + (r.asked || 0) + " " + (RC_UNIT[r.k] || "");
    head.appendChild(back); head.appendChild(tag);
    doc.appendChild(head);

    var t = document.createElement("div");
    t.className = "rc-dt"; t.textContent = r.title || "";
    doc.appendChild(t);

    var m = document.createElement("div");
    m.className = "rc-dm";
    m.textContent = (r.d || "") + (r.k === "call" && r.who ? " · " + r.who + " 的连线" : " · 本档留底");
    doc.appendChild(m);

    var acts = document.createElement("div");
    acts.className = "rc-acts";
    if (r.k === "news" || r.k === "letter") {
      acts.appendChild(rcBtn("▶ 原速重听", function () { rcPlayAll(r, 0.95); }, "warm"));
      acts.appendChild(rcBtn("🐢 慢速 0.7", function () { rcPlayAll(r, 0.7); }));
    }
    acts.appendChild(rcBtn("🗑 删掉这条", function () {
      store.recaps.splice(idx, 1); save(); renderRecapBadge(); renderRecapList();
      toast("🗑 清掉一条留底");
    }, "danger"));
    doc.appendChild(acts);

    if (r.k === "news") {
      var sc = document.createElement("div");
      sc.className = "rc-script";
      var parts = r.text.split("@@");
      sc.appendChild(document.createTextNode(parts[0]));
      r.answers.forEach(function (ans, k) {
        var mine = (r.mine || [])[k] || "";
        var ok = norm(mine) === norm(ans);
        var b = document.createElement("button");
        b.type = "button";
        b.className = "rc-b " + (ok ? "ok" : "no");
        if (ok) b.textContent = ans;
        else {
          var s = document.createElement("s"); s.textContent = mine || "——";
          b.appendChild(s); b.appendChild(document.createTextNode(" → " + ans));
        }
        b.title = "点一下听这个词";
        b.onclick = function () { rcSayWord(ans, r); };
        sc.appendChild(b);
        sc.appendChild(document.createTextNode(parts[k + 1] || ""));
      });
      doc.appendChild(sc);
    } else if (r.k === "letter") {
      var src = document.createElement("div");
      src.className = "rc-src"; src.textContent = r.text;
      doc.appendChild(src);
      (r.qs || []).forEach(function (q, k) {
        var pick = (r.picks || [])[k];
        var good = pick === q.ok;
        var row = document.createElement("div");
        row.className = "rc-q";
        var qq = document.createElement("div"); qq.className = "rc-qq"; qq.textContent = "Q" + (k + 1) + ". " + q.q;
        row.appendChild(qq);
        var mine = document.createElement("div"); mine.className = "rc-a " + (good ? "ok" : "no");
        mine.textContent = (good ? "✓ " : "✗ ") + (q.opts[pick] || "没作答");
        row.appendChild(mine);
        if (!good) {
          var fix = document.createElement("div"); fix.className = "rc-a ok";
          fix.textContent = "✓ " + q.opts[q.ok];
          row.appendChild(fix);
        }
        doc.appendChild(row);
      });
    } else if (r.k === "call") {
      (r.turns || []).forEach(function (tt, k) {
        var pick = (r.picks || [])[k];
        var good = pick === tt.ok;
        var row = document.createElement("div");
        row.className = "rc-turn";
        var top = document.createElement("div"); top.className = "rc-ttop";
        var line = document.createElement("div"); line.className = "rc-line"; line.textContent = tt.line;
        var pb = rcBtn("🔊", function () { speak(tt.line, { voice: "caller", raw: true }); }, "mini");
        top.appendChild(line); top.appendChild(pb);
        row.appendChild(top);
        var mine = document.createElement("div"); mine.className = "rc-a " + (good ? "ok" : "no");
        mine.textContent = (good ? "✓ " : "✗ ") + "你：" + (tt.opts[pick] || "没作答");
        row.appendChild(mine);
        if (!good) {
          var fix = document.createElement("div"); fix.className = "rc-a ok";
          fix.textContent = "✓ 更好：" + tt.opts[tt.ok];
          row.appendChild(fix);
        }
        doc.appendChild(row);
      });
    }

    body.appendChild(doc);
  }

  /* =============================================================
     事件绑定
     ============================================================= */
  $("btnWarm").onclick = openWarm;
  $("warmClose").onclick = function () { closeWarm(true); };
  $("btnDaily").onclick = startDaily;
  $("btnAch").onclick = openAch;
  $("btnRec").onclick = openRecap;
  $("rcClose").onclick = function () { $("rcSheet").classList.remove("on"); };
  renderRecapBadge();
  $("achClose").onclick = function () { $("achSheet").classList.remove("on"); };
  $("btnQueue").onclick = function () { renderQueueSheet(); $("qSheet").classList.add("on"); };
  $("qClose").onclick = function () { $("qSheet").classList.remove("on"); };
  $("btnStop").onclick = pauseSession;
  $("btnResume").onclick = resumeSession;
  /* 开播前挑搭档：搭档不再占首屏，点开播才出现，选完直接进节目 */
  var startAfterCast = null;
  function openCastSheet(fn) {
    startAfterCast = fn;
    renderCast();
    $("castSheet").classList.add("on");
  }
  $("castClose").onclick = function () {
    startAfterCast = null;
    $("castSheet").classList.remove("on");
  };
  $("castStart").onclick = function () {
    var fn = startAfterCast;
    startAfterCast = null;
    $("castSheet").classList.remove("on");
    if (fn) fn();
  };
  $("btnGo").onclick = function () {
    if (store.live && !confirm("新开一场会覆盖当前存档（第 " + store.live.idx + " 档）。确定？")) return;
    openCastSheet(function () {
      if (nightCleared()) startSession();
      else startNight();
    });
  };
  $("btnFree").onclick = function () {
    if (store.live && !confirm("自由播出会覆盖当前存档（第 " + store.live.idx + " 档）。确定？")) return;
    openCastSheet(function () { startSession(); });
  };
  $("btnNightLog").onclick = openNightLog;
  $("storyClose").onclick = function () {
    $("storySheet").classList.remove("on");
    $("storyGo").hidden = false;
  };

  /* 静音开关：只关声音（语音包 / 系统朗读 / 音效），节目流程照常推进 */
  function renderMute() {
    $("btnMute").textContent = store.muted ? "🔇" : "🔊";
    $("btnMute").title = store.muted ? "已静音：点一下恢复声音" : "静音：只关声音，不影响节目流程";
  }
  $("btnMute").onclick = function () {
    store.muted = !store.muted;
    audioEl.muted = store.muted;
    save(); renderMute();
    if (!store.muted) SFX.tick();
    toast(store.muted ? "🔇 已静音——节目照常，只是没声" : "🔊 声音回来了");
  };
  renderMute();

  /* 音质开关：自动 → 省流 → 高清，循环。省流库体积只有高清的 73% */
  function renderLite() {
    var b = $("btnLite");
    var mode = store.liteAudio === null ? "auto" : (store.liteAudio ? "lite" : "full");
    b.textContent = mode === "lite" ? "📶" : (mode === "full" ? "🎧" : "📶");
    b.classList.toggle("on", mode === "lite");
    b.title = mode === "auto"
      ? "音质：自动（按网络选，当前" + (liteOn() ? "省流" : "高清") + "）"
      : (mode === "lite" ? "音质：省流 32k / 单词 40k" : "音质：高清 48k");
  }
  $("btnLite").onclick = function () {
    var mode = store.liteAudio === null ? "auto" : (store.liteAudio ? "lite" : "full");
    store.liteAudio = mode === "auto" ? true : (mode === "lite" ? false : null);
    save(); renderLite();
    var now = store.liteAudio === null ? "auto" : (store.liteAudio ? "lite" : "full");
    toast(now === "auto" ? "📶 音质自动：当前" + (liteOn() ? "省流" : "高清")
          : (now === "lite" ? "📶 省流音质：省 1/4 流量，单词仍清晰" : "🎧 高清音质：48k 原声"));
  };
  renderLite();

  /* 直播键盘快捷键：1–4 / A–D 选当前选项，R 重听（热耳有自己的按键逻辑） */
  document.addEventListener("keydown", function (e) {
    if (!LIVE.on || LIVE.inWarm) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var tag = ((e.target && e.target.tagName) || "").toLowerCase();
    if (tag === "input" || tag === "textarea") return;
    if (!$("s-live").classList.contains("is-active")) return;
    if ($("overlay").classList.contains("is-open") || $("curtain").classList.contains("on")) return;
    if (document.querySelector(".sheet.on")) return;
    var k = (e.key || "").toLowerCase();
    if (k === "r") { if (LIVE.replay) { e.preventDefault(); LIVE.replay(); } return; }
    var i = "1234".indexOf(e.key);
    if (i < 0) i = "abcd".indexOf(k);
    if (i < 0) return;
    var ids = ["choices", "reqOpts", "lq", "brkOpts", "criOpts", "spQ"];
    for (var bi = 0; bi < ids.length; bi++) {
      var box = $(ids[bi]);
      if (!box || box.hidden || box.classList.contains("locked")) continue;
      var btns = box.querySelectorAll(".choice");
      if (!btns.length) continue;
      if (btns[i]) { e.preventDefault(); btns[i].click(); }
      return;
    }
    // 兜底：新玩法（对谈 / 声轨校对等）的选项容器不一定带 id，按未锁定的第一组选项接键
    var any = $("progBody") ? $("progBody").querySelectorAll(".choices:not(.locked) .choice") : [];
    if (any.length && any[i]) { e.preventDefault(); any[i].click(); return; }
    // 突发抉择（赞助加单 / 信号事故）落在下方操作条上，也接 1、2
    var ctr = $("ctrRow");
    if (ctr) {
      var cb = [];
      for (var ci = 0; ci < ctr.children.length; ci++) {
        var el = ctr.children[ci];
        if (el && el.tagName === "BUTTON" && !el.disabled && el.offsetParent !== null) cb.push(el);
      }
      if (cb.length && cb[i]) { e.preventDefault(); cb[i].click(); }
    }
  });

  renderAchCount();
  refreshHome();

  // 调试/自测钩子（不影响正常玩法）
  // 历史版本由 sw.js 注销，新会话直接加载随包资源。

  /* =============================================================
     三分钟试听：一档就收，收完给两条路（继续完整节目 / 换一通再听）
     台面上同时区分「试听 → 作答 → 收录」三态
     ============================================================= */
  function tstateSet(k, txt) {
    var s = $("paperSheet");
    if (s) s.setAttribute("data-taste", k);
    var p = $("tstate");
    if (p) { p.hidden = false; p.setAttribute("data-k", k); p.textContent = txt; }
  }
  // 包一层 speak / showDone：不改内部调用，只顺手把台面状态点亮
  var _speakTaste = speak;
  speak = function (text, opt) {
    if (LIVE && LIVE.taste) tstateSet("listen", "试听 · 先听声音");
    return _speakTaste(text, opt);
  };
  var _doneTaste = showDone;
  showDone = function (ep, note) {
    if (LIVE && LIVE.taste) tstateSet("collect", "收录 · 这段留下了");
    return _doneTaste(ep, note);
  };
  // 试听只播一档：第二档开始时收尾，而不是继续排节目
  var _nextTaste = nextShow;
  nextShow = function (isFirst) {
    if (LIVE && LIVE.taste && !isFirst) { finishTaste(); return; }
    return _nextTaste(isFirst);
  };

  function startTaste() {
    if (LIVE.on) return;
    startSession(false, false, true);
    LIVE.taste = true;
    tstateSet("listen", "试听 · 先听声音");
    toast("🎧 试听模式：这一档听完就收，随时可以接着看整晚");
  }

  function finishTaste() {
    if (!LIVE.taste) return;
    LIVE.taste = false;
    var cu = $("curtain"); if (cu) cu.classList.remove("on");
    stopSpeak();
    tstateSet("collect", "收录 · 这段留下了");
    var box = $("tasteEnd");
    if (!box) return;
    var rq = $("teReq");
    if (rq) {
      var cleared = LIVE.reqCleared || 0, left = store.queue.length;
      if (cleared || left) {
        rq.hidden = false;
        rq.textContent = (cleared ? "今晚清了 " + cleared + " 条点播" : "点播单还没动") +
          (left ? " · 还有 " + left + " 条等着" : " · 单子清空了");
      } else rq.hidden = true;
    }
    box.hidden = false;
    try { $("teMore").focus(); } catch (e) {}
  }

  $("teMore").onclick = function () {
    $("tasteEnd").hidden = true;
    tstateSet("listen", "试听 · 先听声音");
    if (LIVE.on) continueSession(); else startSession();
  };
  // 第二条路：换一通电话再听一次（同类型下一档），不为看完整节目也可多试一次
  $("teAgain").onclick = function () {
    $("tasteEnd").hidden = true;
    if (LIVE.on) pauseSession();
    store.live = null; save();
    startTaste();
  };

  // 题目选项一出现就切「作答」——试听里也要让人知道自己该做什么
  (function () {
    var body = $("progBody");
    if (!body || !window.MutationObserver) return;
    new MutationObserver(function () {
      if (!LIVE || !LIVE.taste) return;
      if (body.querySelector(".choices .choice") || $("abCheck")) {
        tstateSet("answer", "作答 · 挑一句最得体的");
      }
    }).observe(body, { childList: true, subtree: true });
  })();

  if ($("btnTaste")) $("btnTaste").onclick = startTaste;

  // 首屏不留键盘空档：Enter/Space 开播（有存档就续播），T 试听
  document.addEventListener("keydown", function (e) {
    if (LIVE.on) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var tag = ((e.target && e.target.tagName) || "").toLowerCase();
    if (tag === "input" || tag === "textarea") return;
    var home = $("s-home");
    if (!home || !home.classList.contains("is-active")) return;
    var k = e.key || "";
    if (k === "Enter" || k === " ") {
      if (tag === "button") return;                 // 焦点在按钮上就交给按钮
      e.preventDefault();
      if ($("btnResume") && !$("btnResume").hidden) $("btnResume").click();
      else $("btnGo").click();
    }
  });
  // 试听收尾卡：键盘 2 换一通电话再听
  document.addEventListener("keydown", function (e) {
    var te = $("tasteEnd");
    if (!te || te.hidden) return;
    if (e.key === "2") { e.preventDefault(); $("teAgain").click(); }
  });
  // 转场幕布本来只认点击，补一个回车/空格，纯键盘才走得下去
  document.addEventListener("keydown", function (e) {
    var cur = $("curtain");
    if (!cur || !cur.classList.contains("on")) return;
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    cur.click();
  });

  window.__MF = {
    store: function () { return store; },
    live: function () { return LIVE; },
    gain: gain, FQ: FQ, sigMax: sigMax, gearLv: gearLv, queueCap: queueCap,
    pushRequest: pushRequest, showRequest: showRequest, showCrisis: showCrisis,
    renderGear: renderGear, renderQueueSheet: renderQueueSheet, refreshHome: refreshHome,
    checkAch: checkAch, rankOf: rankOf, save: save, ACHS: ACHS,
    importStore: importStore, exportStore: exportStore,   // 调试：整档导入导出
    show: show,                                   // 调试：直接切界面（截图用）
    showLetter: showLetter,   // 调试：单测单个节目
    enterShow: enterShow, META: META,                        // 调试：直接切到指定节目类型（自测/截图）
    showAd: showAd, ADS: ADS,                     // 调试：广告口播单测
    audio: audioEl, audDir: audDir, liteOn: liteOn, speak: speak,  // 调试：音质分级
    LETTERS: LETTERS, CALLS: CALLS, NEWS: NEWS,
    // 新增：天气 / 生涯 / 编排 / 搭档
    WX: WX, WEATHERS: WEATHERS, NIGHTS: NIGHTS, CASTS: CASTS, CAST: CAST,
    NIGHT_CLOSE: NIGHT_CLOSE, nightNow: nightNow, nightCleared: nightCleared,
    bondLv: bondLv, planEffects: planEffects, gainMul: gainMul,
    renderNight: renderNight, renderCast: renderCast,
    renderWeather: renderWeather, startNight: startNight, startSession: startSession,
    showStory: showStory, openNightLog: openNightLog, finishNight: finishNight,
    nightGoalMet: nightGoalMet, nightTick: nightTick,
    crisisCovered: crisisCovered, crisisTape: crisisTape,
    crisisDrunk: crisisDrunk, crisisAd: crisisAd,
    // 生词本
    lookupWord: lookupWord, addWord: addWord, removeWord: removeWord,
    dueWords: dueWords, reviewWord: reviewWord, DECK_INDEX: DECK_INDEX,
    wordsMarkdown: wordsMarkdown, wordsCsv: wordsCsv, openWordBank: openWordBank,
  };
})();
