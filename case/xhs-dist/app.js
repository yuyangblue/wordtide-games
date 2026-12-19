/* 小红书容器：图片走 window.IMGS（base64），回落到相对路径 */
function IMG(n){return (window.IMGS&&window.IMGS[n])||("img/"+n);}
document.addEventListener("click",function(e){var t=e.target;while(t&&t!==document){if(t.getAttribute&&t.getAttribute("data-reload")){location.reload();return;}t=t.parentNode;}},true);

/* ============ lexicon ============ */
var DICT=Object.create(null);
(function(){
  var raw="door|dɔː|门;closed|kləʊzd|关上的;behind|bɪˈhaɪnd|在……后面;open|ˈəʊpən|开;side|saɪd|一侧"
+";four|fɔː|四;digits|ˈdɪdʒɪts|数字位;red|red|红的;light|laɪt|灯;handle|ˈhændl|把手"
+";somewhere|ˈsʌmweə|某处;room|ruːm|房间;number|ˈnʌmbə|号码;reason|ˈriːzn|原因;blank|blæŋk|空白的"
+";grille|ɡrɪl|话筒网罩;warm|wɔːm|温的;fingers|ˈfɪŋɡəz|手指;someone|ˈsʌmwʌn|某人;talking|ˈtɔːkɪŋ|说话"
+";minutes|ˈmɪnɪts|分钟;ago|əˈɡəʊ|以前;thin|θɪn|细的;ring|rɪŋ|环;tape|teɪp|胶带；磁带"
+";stuck|stʌk|粘着;stand|stænd|支架;kind|kaɪnd|种类;engineer|ˌendʒɪˈnɪə|录音师;uses|ˈjuːzɪz|使用"
+";mark|mɑːk|标记;channel|ˈtʃænl|通道；声道;desk|desk|控制台;pulled|pʊld|拉;rest|rest|其余"
+";strip|strɪp|条;white|waɪt|白;above|əˈbʌv|在上方;pencil|ˈpensl|铅笔;midnight|ˈmɪdnaɪt|午夜"
+";wall|wɔːl|墙;clock|klɒk|钟;stopped|stɒpt|停;second|ˈsekənd|秒;hand|hænd|指针"
+";twitches|ˈtwɪtʃɪz|抽动;holds|həʊldz|停住;glass|ɡlɑːs|玻璃;cold|kəʊld|冷的;chair|tʃeə|椅子"
+";turned|tɜːnd|转向;toward|təˈwɔːd|朝向;cushion|ˈkʊʃn|坐垫;shape|ʃeɪp|形状;sitting|ˈsɪtɪŋ|坐"
+";floor|flɔː|地板;scuff|skʌf|擦痕;marks|mɑːks|痕迹;dragged|dræɡd|被拖;hurry|ˈhʌri|匆忙"
+";file|faɪl|档案;cabinet|ˈkæbɪnət|柜子;bottom|ˈbɒtəm|底部;drawer|drɔː|抽屉;papers|ˈpeɪpəz|文件"
+";duty|ˈdjuːti|值班;log|lɒɡ|日志;page|peɪdʒ|页;torn|tɔːn|撕下的;loose|luːs|松脱的;edge|edʒ|边缘"
+";fresh|freʃ|新的;briefcase|ˈbriːfkeɪs|公文包;locked|lɒkt|锁着;leather|ˈleðə|皮革"
+";scuffed|skʌft|磨旧;hotel|həʊˈtel|旅馆;tag|tæɡ|标签;shifts|ʃɪfts|移动;inside|ɪnˈsaɪd|里面"
+";lift|lɪft|拿起;headphones|ˈhedfəʊnz|耳机;cable|ˈkeɪbl|线缆;coiled|kɔɪld|盘绕"
+";dropped|drɒpt|掉下;left|left|左;cup|kʌp|耳罩;cracked|krækt|裂了;steel|stiːl|钢的"
+";keypad|ˈkiːpæd|按键板;anything|ˈeniθɪŋ|任何东西;right|raɪt|正确的;notice|ˈnəʊtɪs|告示"
+";programme|ˈprəʊɡræm|节目单;sheets|ʃiːts|纸;staff|stɑːf|员工;rota|ˈrəʊtə|排班表"
+";drill|drɪl|演习;fire|ˈfaɪə|火;name|neɪm|名字;circled|ˈsɜːkld|圈出;twice|twaɪs|两次"
+";dark|dɑːk|暗的;except|ɪkˈsept|除了;small|smɔːl|小的;machine|məˈʃiːn|机器;reel|riːl|带盘"
+";threaded|ˈθredɪd|穿好带;nobody|ˈnəʊbədi|没人;booth|buːð|控制间;control|kənˈtrəʊl|控制"
+";breaker|ˈbreɪkə|断路器;panel|ˈpænl|面板;row|rəʊ|排;ceramic|səˈræmɪk|陶瓷;fuses|ˈfjuːzɪz|保险丝"
+";empty|ˈempti|空的;socket|ˈsɒkɪt|插座;middle|ˈmɪdl|中间;label|ˈleɪbl|标签;worn|wɔːn|磨旧"
+";letters|ˈletəz|字母;patch|pætʃ|接线;leads|liːdz|引线;hangs|hæŋz|垂着;plug|plʌɡ|插头"
+";reels|riːlz|带盘;slot|slɒt|插槽;width|wɪdθ|宽度;cassette|kəˈset|磁带盒;counter|ˈkaʊntə|计数器"
+";frozen|ˈfrəʊzn|停住;bench|bentʃ|工作台;wrenches|ˈrentʃɪz|扳手;roll|rəʊl|卷"
+";soldering|ˈsɒldərɪŋ|焊接;iron|ˈaɪən|烙铁;gone|ɡɒn|已经;careful|ˈkeəfl|仔细的"
+";person|ˈpɜːsn|人;keeps|kiːps|保存;tin|tɪn|铁盒;tobacco|təˈbækəʊ|烟丝;lid|lɪd|盖"
+";spare|speə|备用;rating|ˈreɪtɪŋ|规格;fifty|ˈfɪfti|五十;shelf|ʃelf|架子;every|ˈevri|每个"
+";card|kɑːd|卡片;hatch|hætʃ|检修口;bolted|ˈbəʊltɪd|螺栓固定;corners|ˈkɔːnəz|四角"
+";crawlspace|ˈkrɔːlspeɪs|爬行空间;stored|stɔːd|存放;beyond|bɪˈjɒnd|在那边;circuit|ˈsɜːkɪt|电路"
+";stays|steɪz|保持;boxes|ˈbɒksɪz|箱子;drawers|drɔːz|抽屉;typed|taɪpt|打字的;shut|ʃʌt|关"
+";photograph|ˈfəʊtəɡrɑːf|照片;host|həʊst|主持人;years|jɪəz|年;shift|ʃɪft|班次;ended|ˈendɪd|结束"
+";signature|ˈsɪɡnətʃə|签名;missing|ˈmɪsɪŋ|缺失;work|wɜːk|工作;cleared|klɪəd|收拾干净;lamp|læmp|台灯"
+";burning|ˈbɜːnɪŋ|亮着;logbook|ˈlɒɡbʊk|登记簿;tonight|təˈnaɪt|今晚;dash|dæʃ|横线;until|ənˈtɪl|直到"
+";station|ˈsteɪʃn|电台;better|ˈbetə|更好的;newer|ˈnjuːə|更新的;top|tɒp|顶部;bare|beə|光秃的"
+";bulb|bʌlb|灯泡;dead|ded|坏的;doorway|ˈdɔːweɪ|门口;corridor|ˈkɒrɪdɔː|走廊;fast|fɑːst|快"
+";mean|miːn|意思是;fader|ˈfeɪdə|推子;slides|slaɪdz|滑;further|ˈfɜːðə|更远;rolling|ˈrəʊlɪŋ|录音中"
+";thirty|ˈθɜːti|三十;seconds|ˈsekəndz|秒;too|tuː|太;count|kaʊnt|数;plug|plʌɡ|插入"
+";monitor|ˈmɒnɪtə|监听;jack|dʒæk|插孔;tone|təʊn|底噪;scraping|ˈskreɪpɪŋ|刮擦;voice|vɔɪs|声音"
+";close|kləʊs|近;jammed|dʒæmd|卡住;night|naɪt|夜;weekend|ˈwiːkend|周末;roster|ˈrɒstə|名册"
+";building|ˈbɪldɪŋ|楼;signed|saɪnd|签字;week|wiːk|周;confession|kənˈfeʃn|自白;erased|ɪˈreɪzd|抹掉"
+";chose|tʃəʊz|选中;brought|brɔːt|带来;waited|ˈweɪtɪd|等;dust|dʌst|灰尘;smell|smel|气味"
+";kept|kept|留着;signed out|签退";
  raw.split(";").forEach(function(p){
    var a=p.split("|");
    if(a.length===3) DICT[a[0].toLowerCase()]=[a[1],a[2]];
  });
  var common="the|这；该;a|一个;an|一个;and|和;or|或;but|但是;not|不;no|没有;of|的;to|到；向"
+";in|在……里;on|在……上;at|在;from|从;with|带着；和;for|为了;is|是;are|是;was|曾是;were|曾是"
+"|be|是;been|曾经;it|它;its|它的;this|这个;that|那个;you|你;your|你的;my|我的;we|我们"
+"|he|他;she|她;they|他们;his|他的;her|她的;them|他们;as|像；作为;so|所以;then|然后;there|那里"
+"|here|这里;when|当……时;what|什么;who|谁;how|怎样;if|如果;all|全部;one|一;two|二;three|三"
+"|four|四;five|五;six|六;zero|零;until|直到;than|比;too|太；也;very|很;only|只;after|之后"
+"|before|之前;again|再次;still|仍然;just|刚刚;now|现在;out|出去;up|向上;down|向下;over|在……上方"
+"|under|在……下面;into|进入;off|离开;back|回来;every|每个;some|一些;any|任何;nothing|什么都没有"
+"|nobody|没有人;everything|一切;something|某物;someone|某人;about|关于;through|穿过;across|穿过"
+"|between|在……之间;behind|在……后面;beside|在……旁边;near|靠近;away|远离;same|相同的"
+"|also|也;because|因为;while|当……时;more|更多;most|最多;many|许多;much|许多;few|很少";
  common.split(";").forEach(function(p){
    var a=p.split("|");
    if(a.length===2 && !DICT[a[0].toLowerCase()]) DICT[a[0].toLowerCase()]=["",a[1]];
  });
  /* cases 03-05 */
  var extra=""
+"brass|brɑːs|黄铜;fixer|ˈfɪksə|定影液;somebody|ˈsʌmbədi|某人;signal|ˈsɪɡnəl|信号;shop|ʃɒp|店铺;bottle|ˈbɒtl|瓶子;van|væn|货厢;wet|wet|湿的"
+"fourteen|ˌfɔːˈtiːn|十四;frame|freɪm|画面；相框;stamp|stæmp|压印;morning|ˈmɔːnɪŋ|早晨;printed|ˈprɪntɪd|印出来的;witness|ˈwɪtnəs|证人;shutter|ˈʃʌtə|卷帘门;street|striːt|街道"
+"outside|ˌaʊtˈsaɪd|外面;rain|reɪn|雨;lock|lɒk|锁;dial|ˈdaɪəl|拨盘;line|laɪn|线路;dated|ˈdeɪtɪd|标着日期;seal|siːl|铅封;pot|pɒt|花盆"
+"standing|ˈstændɪŋ|立着;cork|kɔːk|软木塞;digitalis|ˌdɪdʒɪˈteɪlɪs|洋地黄;drop|drɒp|一滴;front|frʌnt|正面;clean|kliːn|干净的;pavement|ˈpeɪvmənt|人行道;enough|ɪˈnʌf|足够的"
+"lay|leɪ|摊开;case|keɪs|案子；箱子;wire|ˈwaɪə|铁丝;print|prɪnt|相片;paper|ˈpeɪpə|纸;half|hɑːf|一半;berth|bɜːθ|卧铺;dry|draɪ|干的"
+"mail|meɪl|邮件;sack|sæk|麻袋;whole|həʊl|整个的;grey|ɡreɪ|灰的;shed|ʃed|棚屋;soil|sɔɪl|泥土;month|mʌnθ|月份;heart|hɑːt|心脏"
+"handwritten|ˌhændˈrɪtn|手写的;tincture|ˈtɪŋktʃə|酊剂;foxglove|ˈfɒksɡlʌv|毛地黄;junction|ˈdʒʌŋkʃn|道岔;injured|ˈɪndʒəd|受伤的;signalman|ˈsɪɡnəlmən|信号员;service|ˈsɜːvɪs|后勤车厢;receipt|rɪˈsiːt|收据"
+"third|θɜːd|三分之一;scraped|skreɪpt|刮掉的;combination|ˌkɒmbɪˈneɪʃn|密码组合;till|tɪl|收银抽屉;upstairs|ˌʌpˈsteəz|楼上;cash|kæʃ|现金;entry|ˈentri|条目;flat|flæt|平的"
+"narrow|ˈnærəʊ|窄的;enlarger|ɪnˈlɑːdʒə|放大机;developer|dɪˈveləpə|显影液;column|ˈkɒləm|一栏;fogged|fɒɡd|灰化的;strongbox|ˈstrɒŋbɒks|钱箱;carry|ˈkæri|搬；携带;country|ˈkʌntri|乡野"
+"strapped|stræpt|用带子绑住;rim|rɪm|轮缘;metal|ˈmetl|金属;trunk|trʌŋk|大箱子;stove|stəʊv|炉子;chalk|tʃɔːk|粉笔;hearing|ˈhɪərɪŋ|听证会;chained|tʃeɪnd|用链子锁住的"
+"manifest|ˈmænɪfest|清单;stack|stæk|堆叠;jar|dʒɑː|罐子;moss|mɒs|苔藓;handprint|ˈhændprɪnt|手印;padlock|ˈpædlɒk|挂锁;hasp|hæsp|锁扣;knife|naɪf|刀"
+"failure|ˈfeɪljə|衰竭;flower|ˈflaʊə|花;coat|kəʊt|大衣;tomorrow|təˈmɒrəʊ|明天;dilute|daɪˈluːt|稀释;agent|ˈeɪdʒənt|中介;catalogue|ˈkætəlɒɡ|清点;portrait|ˈpɔːtreɪt|肖像"
+"corner|ˈkɔːnə|角落;halfway|ˌhɑːfˈweɪ|半途;dusty|ˈdʌsti|积灰的;electricity|ɪˌlekˈtrɪsəti|电；电费;mortice|ˈmɔːtɪs|暗锁的;bolt|bəʊlt|插销;holder|ˈhəʊldə|标牌框;rubber|ˈrʌbə|橡皮"
+"penny|ˈpeni|便士;wood|wʊd|木头;wedding|ˈwedɪŋ|婚礼;christening|ˈkrɪsnɪŋ|洗礼;uniform|ˈjuːnɪfɔːm|制服;envelope|ˈenvələʊp|信封;addressed|əˈdrest|写了地址的;posted|ˈpəʊstɪd|寄出的"
+"wedged|wedʒd|卡住的;window|ˈwɪndəʊ|窗;painted|ˈpeɪntɪd|涂过的;vinegar|ˈvɪnɪɡə|醋;since|sɪns|自从;peg|peɡ|夹子;swinging|ˈswɪŋɪŋ|晃动的;scorched|skɔːtʃt|烤焦的"
+"enamel|ɪˈnæml|搪瓷;sink|sɪŋk|水槽;drain|dreɪn|排水口;tap|tæp|水龙头;darkroom|ˈdɑːkruːm|暗房;timer|ˈtaɪmə|计时器;bent|bent|弯的;heel|hiːl|手掌根"
+"curtain|ˈkɜːtn|帘子;condenser|kənˈdensə|聚光镜;negative|ˈneɡətɪv|底片;carrier|ˈkæriə|底片夹;rectangle|ˈrektæŋɡl|长方形;bath|bɑːθ|液盘;letterhead|ˈletəhed|信笺;licensed|ˈlaɪsnst|获准营业的"
+"photograph|ˈfəʊtəɡrɑːf|拍摄；照片;trap|træp|遮光门；陷阱;store|stɔː|储藏室;alight|əˈlaɪt|烧着的;sister|ˈsɪstə|姐妹;meant|ment|意味着;loud|laʊd|大声地;brother|ˈbrʌðə|兄弟"
+"own|əʊn|拥有;roof|ruːf|屋顶;arm|ɑːm|手臂;lens|lenz|镜头;mouth|maʊθ|嘴;wake|weɪk|醒来;slow|sləʊ|放慢;engine|ˈendʒɪn|引擎"
+"suitcase|ˈsuːtkeɪs|行李箱;rack|ræk|架子;latch|lætʃ|闩上;shaving|ˈʃeɪvɪŋ|刮脸;mirror|ˈmɪrə|镜子;comb|kəʊm|梳子;razor|ˈreɪzə|剃刀;water|ˈwɔːtə|水"
+"thumbnail|ˈθʌmneɪl|指甲盖大小;whisky|ˈwɪski|威士忌;farm|fɑːm|农场;neither|ˈniːðə|两者都不;minute|ˈmɪnɪt|分钟;slept|slept|睡过;pillow|ˈpɪləʊ|枕头;laundry|ˈlɔːndri|洗衣"
+"crease|kriːs|折痕;ticket|ˈtɪkɪt|票;punched|pʌntʃt|剪过票的;luggage|ˈlʌɡɪdʒ|行李;paperwork|ˈpeɪpəwɜːk|文书;handbrake|ˈhændbreɪk|手制动;wheel|wiːl|轮;brake|breɪk|制动"
+"applied|əˈplaɪd|施加;released|rɪˈliːst|松开;nowhere|ˈnəʊweə|荒野;spike|spaɪk|纸签钉;telegram|ˈtelɪɡræm|电报;slip|slɪp|纸条;reach|riːtʃ|到达;lantern|ˈlæntən|提灯"
+"kettle|ˈketl|水壶;coal|kəʊl|煤;lead|led|铅;pinned|pɪnd|钉住的;tagged|tæɡd|挂了牌的;rope|rəʊp|用绳捆;badly|ˈbædli|糟糕地;stencil|ˈstensl|喷印"
+"blanket|ˈblæŋkɪt|毯子;lawyer|ˈlɔɪə|律师;pretext|ˈpriːtekst|借口;report|rɪˈpɔːt|报告;content|ˈkɒntent|内容;sealing|ˈsiːlɪŋ|施封;carbon|ˈkɑːbən|复写纸;readable|ˈriːdəbl|可辨认的"
+"platform|ˈplætfɔːm|站台;pane|peɪn|窗玻璃;breathe|briːð|呼吸;orchid|ˈɔːkɪd|兰花;bell|bel|钟罩;ring|rɪŋ|圈;magenta|məˈdʒentə|紫红色;colour|ˈkʌlə|颜色"
+"stem|stem|茎;stake|steɪk|支杆;tarred|tɑːd|涂了焦油的;twine|twaɪn|细麻绳;everywhere|ˈevriweə|到处;stain|steɪn|污渍;bleed|bliːd|渗开;fibre|ˈfaɪbə|纤维"
+"bright|braɪt|亮的;shoulder|ˈʃəʊldə|肩膀;height|haɪt|高度;spread|spred|张开;degree|dɪˈɡriː|度;chart|tʃɑːt|记录表;nail|neɪl|钉子;hour|ˈaʊə|小时"
+"soaked|səʊkt|浸透的;drip|drɪp|滴;broken|ˈbrəʊkən|断掉的;frond|frɒnd|叶;gravel|ˈɡrævl|碎石;aisle|aɪl|小径;potting|ˈpɒtɪŋ|育苗的;paraffin|ˈpærəfɪn|煤油"
+"underneath|ˌʌndəˈniːθ|在下面;rule|ruːl|规矩;plant|plɑːnt|植物;protect|prəˈtekt|守护;seed|siːd|种子;row|rəʊ|一排;label|ˈleɪbl|标签;ringed|rɪŋd|围成一圈的"
+"pruning|ˈpruːnɪŋ|修枝;trowel|ˈtraʊəl|小铲;shears|ʃɪəz|剪刀;oiled|ɔɪld|上过油的;sweep|swiːp|扫;heap|hiːp|一堆;space|speɪs|空间;certificate|səˈtɪfɪkət|证明"
+"post-mortem|ˌpəʊstˈmɔːtəm|尸检;handwriting|ˈhændraɪtɪŋ|笔迹;wick|wɪk|灯芯;cord|kɔːd|拉绳;sash|sæʃ|窗扇;puddle|ˈpʌdl|水洼;sill|sɪl|窗台;husband|ˈhʌzbənd|丈夫"
+"drawn|drɔːn|取出;whose|huːz|谁的;doctor|ˈdɒktə|医生;without|wɪˈðaʊt|没有;opening|ˈəʊpənɪŋ|切开;bequest|bɪˈkwest|遗赠;species|ˈspiːʃiːz|物种;wired|ˈwaɪəd|用铁丝绑的"
+"together|təˈɡeðə|在一起;dyed|daɪd|染过的;root|ruːt|根;realise|ˈrɪəlaɪz|意识到;everyone|ˈevriwʌn|每个人;medicine|ˈmedsn|药;withdrawal|wɪðˈdrɔːəl|取用;roll|rəʊl|胶卷"
+"develop|dɪˈveləp|冲洗；显影;shape|ʃeɪp|轮廓;detail|ˈdiːteɪl|细节;emulsion|ɪˈmʌlʃn|乳剂;register|ˈredʒɪstə|登记簿"
+"man|mæn|男人;came|keɪm|来了;never|ˈnevə|从不;way|weɪ|路；方式;old|əʊld|旧的;black|blæk|黑的;train|treɪn|火车;long|lɒŋ|长的"
+"put|pʊt|放;cut|kʌt|切;air|eə|空气;book|bʊk|簿子;went|went|去了;see|siː|看见;set|set|放；设定;stood|stʊd|站着"
+"feet|fiːt|英尺;paid|peɪd|付了;like|laɪk|像;says|sez|说;wrote|rəʊt|写了;end|end|末端;full|fʊl|满的;key|kiː|钥匙"
+"keys|kiːz|钥匙（复数）;sheet|ʃiːt|一张（纸）;spine|spaɪn|带脊；书脊;plate|pleɪt|底片；盘子;tower|ˈtaʊə|塔;ink|ɪŋk|墨水;chalked|tʃɔːkt|用粉笔写的;trimmed|trɪmd|修剪过的"
+"stacked|stækt|堆着的;statement|ˈsteɪtmənt|陈述;advance|ədˈvɑːns|预先;handover|ˈhændəʊvə|交班;transmitter|trænzˈmɪtə|发射机;silence|ˈsaɪləns|静默;carriage|ˈkærɪdʒ|车厢;sealed|siːld|封着的"
+"dials|ˈdaɪəlz|拨盘;slate|sleɪt|石板;glove|ɡlʌv|手套;mud|mʌd|泥;scrap|skræp|废料;appointment|əˈpɔɪntmənt|预约;visitor|ˈvɪzɪtə|访客;retired|rɪˈtaɪəd|退休的"
+"booking|ˈbʊkɪŋ|预约登记;admission|ədˈmɪʃn|入院；进入;hospital|ˈhɒspɪtl|医院;ward|wɔːd|病房;county|ˈkaʊnti|县；郡;proof|pruːf|证明;guard|ɡɑːd|列车长；看守;wardens|ˈwɔːdnz|执事"
+"vestry|ˈvestri|圣器室;addendum|əˈdendəm|补卷；附录;spiked|spaɪkt|（稿子）被毙掉;alibi|ˈæləbaɪ|不在场证明;lattice|ˈlætɪs|格栅;exonerate|ɪɡˈzɒnəreɪt|排除嫌疑;manifest|ˈmænɪfest|舱单；清单;lead|liːd|铅"
+"angry|ˈæŋɡri|生气的;notice|ˈnəʊtɪs|告示；注意到;weeks|wiːks|周;miles|maɪlz|英里;thousand|ˈθaʊznd|千;burned|bɜːnd|烧过;bottles|ˈbɒtlz|瓶子;sacks|sæks|麻袋"
+"house|haʊs|房子;days|deɪz|天;day|deɪ|天;himself|hɪmˈself|他自己;car|kɑː|车厢；汽车;oil|ɔɪl|油;people|ˈpiːpl|人;each|iːtʃ|每一个"
+"sit|sɪt|坐;run|rʌn|跑；运转;switch|swɪtʃ|开关；交换机;phone|fəʊn|电话;hours|ˈaʊəz|小时;frames|freɪmz|相框;hands|hændz|手;pages|ˈpeɪdʒɪz|页";
  extra.split(";").forEach(function(p){
    var a=p.split("|");
    if(a.length===3) DICT[a[0].toLowerCase()]=[a[1],a[2]];
  });
})();
/* ============ rooms ============ *//* ============ rooms ============ */

var ROOMS={
studio:{
  tag:"CASE 01 · STUDIO",
  img:IMG("studio.jpg"),
  intro:{en:"The door closed behind you and will not open from this side. Four digits, a red light, no handle. Somewhere in this room is the number, and somewhere in this room is the reason the midnight tape is blank.",
         zh:"门在你身后合上，从这一侧打不开。四位数字，一盏红灯，没有把手。这个房间里有那个数字，也有零点那盘磁带为何空白的原因。"},
  hs:[
  {id:"clock",img:IMG("z-clock.jpg"),x:35,y:5,w:10,h:13,name:"THE WALL CLOCK",
   en:"It stopped at 00:47. The second hand twitches once, then holds. The glass is cold; the room is not.",
   zh:"钟停在 00:47。秒针抽动一下，然后不动了。表玻璃是凉的，房间不是。"},
  {id:"mic",img:IMG("z-mic.jpg"),x:34.5,y:27,w:11,h:25,name:"THE MIC",
   en:"The grille is warm under your fingers. Someone was talking into it minutes ago. A thin ring of white tape is stuck to the stand — the kind an engineer uses to mark a channel.",
   zh:"网罩在指尖下还是温的。几分钟前有人对着它说话。话筒架上粘着一圈细细的白胶带——录音师用来标记声道的做法。"},
  {id:"window",img:IMG("z-window.jpg"),x:27,y:18,w:28,h:22,name:"THE CONTROL BOOTH",
   en:"Dark, except one small light over the tape machine. The reel is still threaded. Nobody is in there, and the door to it is on the other side.",
   zh:"一片黑，只有磁带机上方一盏小灯。带盘还穿着带。里面没有人，而通往那里的门在另一侧。"},
  {id:"notice",img:IMG("z-notice.jpg"),x:64,y:9,w:13,h:41,name:"THE NOTICE WALL",
   en:"Programme sheets, a staff rota, and a fire drill notice from 1987. One name is circled twice in red ink. The circle is not old.",
   zh:"节目单、员工排班表，还有一张 1987 年的消防演习通知。有一个名字被红笔圈了两遍，墨迹很新。"},
  {id:"chair",img:IMG("z-chair.jpg"),x:66,y:36,w:16,h:27,name:"THE SECOND CHAIR",
   en:"Pulled out, turned a little toward the desk. The cushion still shows the shape of someone sitting. On the floor: two long scuff marks, as if it was dragged back in a hurry.",
   zh:"椅子被拉出来，略微转向控制台。坐垫上还留着有人坐过的凹痕。地板上两道长擦痕，像是匆忙中被拖回去的。"},
  {id:"cabinet",x:0,y:43,w:20,h:47,name:"THE FILE CABINET",
   en:"The bottom drawer is open, papers half out. A duty log, one page torn loose. The torn edge is fresh.",
   zh:"最下面那格抽屉开着，文件露出一半。一本值班日志，有一页被撕了下来，撕口很新。",
   take:{id:"page",label:"◧ TORN PAGE"}},
  {id:"briefcase",img:IMG("z-briefcase.jpg"),x:63,y:51,w:10,h:19,name:"THE BRIEFCASE",
   en:"Locked. Leather, scuffed, a hotel tag on the handle: ROOM 214. Something shifts inside when you lift it.",
   zh:"锁着。磨旧的皮面，提手上挂着旅馆行李牌：214 房。你抬起来时，里面有东西挪了一下。",
   key:{code:"214",len:3,title:"BRIEFCASE · DIAL",sub:"Three digits on a small brass dial. The tag on the handle already told you something.",fail:"The dial springs back. Wrong.",onOk:"brief"}},
  {id:"phones",x:23,y:62,w:9,h:13,name:"HEADPHONES ON THE FLOOR",
   en:"Studio headphones, cable coiled like someone dropped them mid-step. The left cup is cracked.",
   zh:"监听耳机，线缆盘着，像有人走到一半就丢下了。左边耳罩裂了。",
   take:{id:"phones",label:"◑ HEADPHONES"}},
  {id:"console",img:IMG("z-console.jpg"),x:34,y:71,w:38,h:28,name:"THE DESK",
   en:"Channel three is pulled all the way down. The rest are up. The wiring strip marks two separate feeds: ON AIR, through the fader, and ROOM RECORD, straight from the microphone.",
   zh:"第三路推子被拉到底，其余都在上面。线路标签分成两路：直播经过推子，室内录音从话筒直连。",clue:"fader",retroactiveClue:true},
  {id:"door",img:IMG("z-door.jpg"),x:76,y:2,w:24,h:95,name:"THE DOOR",
   en:"Steel, no handle on this side. A keypad: four digits and a red light. It will not open for anything but the right number.",
   zh:"钢门，这一侧没有把手。一块按键板：四位数字，一盏红灯。除了正确的号码，它不会为任何东西打开。",
   key:{code:"0047",len:4,title:"DOOR · KEYPAD",sub:"Four digits. The red light waits.",fail:"REJECTED · the light stays red",onOk:"go",to:"rack"}}
  ]
},
rack:{
  tag:"CASE 01 · RACK ROOM",
  img:IMG("rack.jpg"),
  intro:{en:"The rack room. Warm dust, one lamp, and a machine that has been waiting all night.",
         zh:"设备间。暖烘烘的灰尘味，一盏灯，一台等了一整夜的机器。"},
  hs:[
  {id:"rackdoor",img:IMG("z-rackdoor.jpg"),x:0,y:20,w:18,h:78,name:"THE DOOR BACK",
   en:"The door to the studio. It opens from this side.",
   zh:"回播音间的门，这一侧能开。",enter:"studio"},
  {id:"breaker",img:IMG("z-breaker.jpg"),x:18,y:12,w:10.5,h:44,name:"THE BREAKER PANEL",
   en:"A steel panel, open. A row of ceramic fuses, and one empty socket in the middle. Under it, a label worn down to two letters: MA—.",
   zh:"钢制配电盘敞着。一排陶瓷保险丝，中间空了一个座。下面标签磨得只剩两个字母：MA——。"},
  {id:"patch",img:IMG("z-patch.jpg"),x:28,y:16,w:11,h:45,name:"THE PATCH PANEL",
   en:"Pencil labels: STU, CTRL, LINE, TAPE. The TAPE lead hangs loose, its plug on the floor.",
   zh:"铅笔标着：STU、CTRL、LINE、TAPE。TAPE 那根线松着，插头垂在地板上。"},
  {id:"deck",img:IMG("z-deck.jpg"),x:48,y:30,w:19,h:24,name:"THE REEL MACHINE",
   en:"Two reels, one still threaded. On the front, a slot the width of a cassette, and a counter frozen at 00:47.",
   zh:"两个卷盘，其中一个还穿着带。机身正面有一道磁带盒宽的插槽，计数器停在 00:47。"},
  {id:"bench",img:IMG("z-bench.jpg"),x:63,y:47,w:34,h:48,name:"THE WORKBENCH",
   en:"Wrenches, a roll of black tape, a soldering iron gone cold. Everything put back where a careful person keeps it.",
   zh:"扳手、一卷黑胶带、凉了的烙铁。东西都归回原位，是个仔细的人。"},
  {id:"tin",img:IMG("z-tin.jpg"),x:74,y:61,w:9,h:12,name:"THE TIN",
   en:"A tobacco tin, lid off. Three spare fuses inside, all the same rating.",
   zh:"一只烟丝铁盒，盖开着。里面三枚备用保险丝，规格一样。",
   take:{id:"fuse",label:"◍ FUSE 10A"}},
  {id:"shelf",img:IMG("z-shelf.jpg"),x:80,y:14,w:20,h:62,name:"THE TAPE SHELF",
   en:"Fifty reels, every label in the same small hand. The slot marked 00:47 is empty; the card is still in it.",
   zh:"五十盘带子，标签都是同一种小字。标着 00:47 的那格空着，卡片还在。"},
  {id:"hatch",img:IMG("z-hatch.jpg"),x:36,y:67,w:22,h:23,name:"THE FLOOR HATCH",
   en:"A steel hatch in the floor, bolted at four corners. Under it, a crawlspace, and something stored beyond.",
   zh:"地上一块钢制检修口，四角螺栓固定。下面是爬行空间，再过去堆着东西。",
   enter:"archive",needPower:true},
  {id:"lamp",img:IMG("z-lamp.jpg"),x:59,y:0,w:13,h:13,name:"THE LAMP",
   en:"The only light in the room, and it is on a different circuit from everything else.",
   zh:"房间唯一的灯，走的是另一路电。"}
  ]
},
archive:{
  tag:"CASE 01 · ARCHIVE",
  img:IMG("archive.jpg"),
  intro:{en:"Boxes, cabinets, and a desk lamp somebody left burning. The air here is dry as paper.",
         zh:"纸箱、档案柜，还有一盏没人关的台灯。这里的空气干得像纸。"},
  hs:[
  {id:"cab",img:IMG("z-cab.jpg"),x:0,y:10,w:33,h:85,name:"THE CABINETS",
   en:"Drawers A to K, every label typed on the same machine. One drawer is not shut.",
   zh:"A 到 K 的抽屉，标签都是同一台打字机打的。有一格没关严。"},
  {id:"drawer",x:16.5,y:53,w:13,h:27,name:"THE OPEN DRAWER",
   en:"The file is thin: one photograph, one page. SHEN LI — host, six years. The staff pass number is 1194. At the bottom, in red: SHIFT ENDED 00:46. SIGNATURE MISSING.",
   zh:"档案很薄：一张照片，一页纸。沈黎——主持人，六年。工牌号 1194。末尾红笔：00:46 交班。签名缺失。",
   take:{id:"photo",label:"▣ FILE PHOTO"}},
  {id:"desk",img:IMG("z-desk.jpg"),x:33,y:50,w:38,h:22,name:"THE DESK",
   en:"A work desk, cleared, except for the logbook and a lamp someone left burning.",
   zh:"一张工作台，收拾得很干净，只剩登记簿和一盏没关的台灯。"},
  {id:"book",img:IMG("z-book.jpg"),x:43,y:54,w:11,h:9,name:"THE LOGBOOK",
   en:"Open at tonight. 00:46, S. LI, handover. 00:51, a dash. Nothing until 06:00.",
   zh:"翻在今晚。00:46，S. LI，交班。00:51，一道横线。之后空白到 06:00。"},
  {id:"board",img:IMG("z-board.jpg"),x:38,y:17,w:25,h:25,name:"THE CORK BOARD",
   en:"Photographs of the station in better years, a fire notice, a shift table. One photograph is newer than the rest: a woman at the mic, shot in this room.",
   zh:"电台风光时候的照片、一张消防通知、一份排班表。有一张比其余的更新：一个女人坐在话筒前，就在这间房里拍的。",
   act:"board"},
  {id:"boxes",img:IMG("z-boxes.jpg"),x:59,y:52,w:17,h:46,name:"THE BOXES",
   en:"Boxes of old programme reels. The top one is open, and empty.",
   zh:"几箱旧节目带。最上面那箱开着，是空的。"},
  {id:"bulb",img:IMG("z-bulb.jpg"),x:48,y:1,w:8,h:10,name:"THE BULB",
   en:"A bare bulb, dead. The lamp on the desk is doing all the work.",
   zh:"一只裸灯泡，坏了。全靠桌上那盏台灯。"},
  {id:"adoor",img:IMG("z-adoor.jpg"),x:77,y:0,w:23,h:100,name:"THE DOORWAY",
   en:"The doorway back to the rack room.",
   zh:"通回设备间的门。",enter:"rack"}
  ]
}
};

/* ============ items ============ */
var ITEMS={
 page:{glyph:"◧",name:"TORN PAGE",sub:"ITEM · PAPER · ONE SHEET",img:IMG("page.jpg"),
  en:"A page torn from the duty log. The hand is small and careful.\n\n00:46 — S. LI, handover.\n00:47 — channel three out.\n00:51 — (smudged, unreadable)\n\nThe bottom edge is ragged. It came out of the book today.",
  zh:"从值班日志上撕下的一页。字迹又小又稳。\n\n00:46 —— S. LI，交班。\n00:47 —— 三路断了。\n00:51 ——（蹭花了，读不出）\n\n下缘参差，是今天才扯下来的。"},
 phones:{glyph:"◑",name:"HEADPHONES",sub:"ITEM · 6.3mm JACK · LEFT CUP CRACKED",img:IMG("phones.jpg"),
  en:"Studio monitor headphones. The left cup is cracked, the cable is coiled, and the plug is a quarter-inch — the size of every jack on that desk.",
  zh:"监听耳机。左耳罩裂了，线盘着，插头是 6.3mm——和控制台上每个插孔都配套。"},
 cass:{glyph:"▤",name:"CASSETTE 00:47",sub:"ITEM · C60 · SPINE MARKED IN MARKER",img:IMG("cass.jpg"),
  en:"A C60 cassette. Someone wrote 00:47 on the spine in marker and then went over it twice.\n\nSide A is wound almost to the end. Side B is untouched.",
  zh:"一盘 C60 磁带。有人在带脊上用马克笔写了 00:47，还描了两遍。\n\nA 面几乎卷到底，B 面没动过。"},
 fuse:{glyph:"◍",name:"FUSE 10A",sub:"ITEM · CERAMIC · SPARE FROM THE TIN",img:IMG("fuse.jpg"),
  en:"A ceramic fuse, 10 amp, the same rating as the empty socket in that panel. The metal ends are still bright.",
  zh:"陶瓷保险丝，10 安，和那块面板上空着的座同规格。两端金属还亮着。"},
 photo:{glyph:"▣",name:"FILE PHOTO",sub:"ITEM · PERSONNEL FILE · SHEN LI",img:IMG("photo.jpg"),
  en:"A staff photograph, older than it looks. On the back, in pencil: S. LI, HOST, NIGHT SHIFT.\n\nShe is smiling at the mic in this very room.",
  zh:"一张员工照，比看上去更旧。背面铅笔写着：S. LI，主持人，夜班。\n\n她就在这间房里对着话筒笑。"},
 tape2:{glyph:"▤",name:"CASSETTE · LINE 4",sub:"ITEM · C60 · WHITE TAPE ON THE SPINE",img:IMG("cass.jpg"),
  en:"A C60 with white tape on the spine and no label. The reels are almost at the end: somebody recorded over whatever was on it before.",
  zh:"一盘脊上贴着白胶带、没有标签的 C60。带子快卷到底了：有人在原来的录音上盖录过。"},
 neg:{glyph:"▥",name:"NEGATIVE STRIP",sub:"ITEM · 35MM · SIX FRAMES",img:IMG("z3-line.jpg"),
  en:"A strip of six frames, cut from a roll somebody did not want developed. Held up to the red lamp you can see shapes but no detail: a doorway, two men, a box.\n\nOn the edge, in the emulsion: 04:10.",
  zh:"六格底片，从一卷有人不愿冲洗的胶卷上剪下来的。对着红灯看，只有轮廓、没有细节：一道门、两个人、一只箱子。\n\n片边乳剂上烧着：04:10。"},
 print:{glyph:"▣",name:"THE PRINT",sub:"ITEM · WET PRINT · STRAIGHT FROM THE FIXER",img:IMG("z3-print.jpg"),
  en:"A print still wet from the fixer. The shop front, the morning after: shutter half down, wet pavement, and a man in a long coat standing across the street with his hands in his pockets.\n\nOn the back, in pencil, in the same small hand as the log: WHO WAS HE.",
  zh:"一张还带着定影液的相片。火灾次日的店面：卷帘半落、路面是湿的，一个穿长大衣的男人双手插在口袋里站在对街。\n\n背面铅字，和日志上同一种小字：WHO WAS HE。"},
 file:{glyph:"▤",name:"THE INQUIRY FILE",sub:"ITEM · RAILWAY BOARD · 14 PAGES",img:IMG("z4-case.jpg"),
  en:"Fourteen pages, typed, with the board's stamp on every one. SIGNAL 14 — FALKEN JUNCTION. Nine dead, forty-one injured, one witness: I. BRANDT, signalman, twenty-two years' service.\n\nPage nine is a signal log. Page fourteen is a room receipt, dated tomorrow, two stops past here.",
  zh:"十四页，打字机打的，每页都有委员会章。14 号信号——FALKEN 道岔。九死、四十一伤，一名证人：I. BRANDT，信号员，值勤二十二年。\n\n第九页是信号日志。第十四页是一张住宿收据，日期是明天，地址在前面两站。"},
 bottle:{glyph:"◍",name:"DIGITALIS TINCTURE",sub:"ITEM · 30 ML · NEARLY EMPTY",img:IMG("z5-bottle.jpg"),
  en:"A dark glass bottle, a third full, cork loose beside it. The printed label has been scraped off and replaced with a handwritten one: FOXGLOVE — DILUTE — 3 DROPS.\n\nThree drops would not empty a 30 ml bottle in a month.",
  zh:"深色玻璃瓶，还剩三分之一，软木塞松在旁边。印刷标签被刮掉，换成了手写的：毛地黄——稀释——三滴。\n\n三滴，一个月也用不完一瓶 30 毫升。"}
};
/* ============ state ============ */
var S=null;
var CASE=null, ENDING=null;

var $=function(s){return document.querySelector(s)};
var scene=$("#scene"),objName=$("#objName"),objText=$("#objText"),objZh=$("#objZh");
var pop=$("#pop"),toastEl=$("#toast");

/* ============ text ============ */
function paint(target,text){
  target.innerHTML="";
  text.split(/(\s+)/).forEach(function(tk){
    if(!tk)return;
    if(/^\s+$/.test(tk)){
      if(tk.indexOf("\n")>=0){
        var n=(tk.match(/\n/g)||[]).length;
        for(var k=0;k<n;k++)target.appendChild(document.createElement("br"));
      }else target.appendChild(document.createTextNode(" "));
      return;
    }
    var m=tk.match(/^([^A-Za-z']*)([A-Za-z][A-Za-z'\-]*)(.*)$/);
    if(!m){target.appendChild(document.createTextNode(tk));return;}
    target.appendChild(document.createTextNode(m[1]));
    var s=document.createElement("span");
    s.className="w"+(WORDBOOK[m[2].toLowerCase()]?" got":"");
    s.textContent=m[2]; s.dataset.w=m[2].toLowerCase();
    s.addEventListener("click",function(e){e.stopPropagation();lookup(s.dataset.w,e)});
    target.appendChild(s);
    target.appendChild(document.createTextNode(m[3]));
  });
}

function dictFind(w){
  if(DICT[w])return {d:DICT[w],base:w};
  var c=[];
  if(/'s$/.test(w))c.push(w.slice(0,-2));
  if(/ies$/.test(w))c.push(w.slice(0,-3)+"y");
  if(/es$/.test(w))c.push(w.slice(0,-2));
  if(/s$/.test(w)&&!/ss$/.test(w))c.push(w.slice(0,-1));
  if(/ed$/.test(w)){c.push(w.slice(0,-2));c.push(w.slice(0,-1));}
  if(/ing$/.test(w)){c.push(w.slice(0,-3));c.push(w.slice(0,-3)+"e");}
  if(/ly$/.test(w))c.push(w.slice(0,-2));
  for(var i=0;i<c.length;i++){if(DICT[c[i]])return {d:DICT[c[i]],base:c[i]};}
  return null;
}
function say(w){
  try{
    if(!window.speechSynthesis)return;
    speechSynthesis.cancel();
    var u=new SpeechSynthesisUtterance(w);
    u.lang="en-GB"; u.rate=0.9;
    var vs=speechSynthesis.getVoices()||[];
    for(var i=0;i<vs.length;i++){ if(/^en[-_]/i.test(vs[i].lang)){u.voice=vs[i];break;} }
    speechSynthesis.speak(u);
  }catch(err){}
}
/* ============ books: evidence book (per case) + word book (across all six) ============ */
var WORDBOOK=Object.create(null);
var bookStoreKey="case-escape-v3.wordbook.v1";
try{
  var savedWords=JSON.parse(localStorage.getItem(bookStoreKey)||"[]");
  if(Array.isArray(savedWords)) savedWords.forEach(function(w){
    if(typeof w==="string" && /^[a-z][a-z'-]*$/.test(w) && dictFind(w)) WORDBOOK[w]=1;
  });
}catch(e){ /* Storage is optional when opening a local file. */ }
function openWordbook(){
  var old=document.getElementById("wb"); if(old){old.parentNode.removeChild(old);return;}
  var d=document.createElement("div"); d.id="wb";
  d.style.cssText="position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:70;width:min(560px,92vw);max-height:76vh;overflow:auto;background:#0b1413;border:1px solid #24403c;border-radius:10px;padding:18px 22px 16px;box-shadow:0 18px 60px rgba(0,0,0,.7)";
  var ws=Object.keys(WORDBOOK);
  var html='<div style="font-family:ui-monospace,Menlo,monospace;font-size:10px;letter-spacing:.22em;color:#3fd2c0">WORD BOOK · '+ws.length+' WORD'+(ws.length===1?'':'S')+'</div>'+
    '<div style="font-family:-apple-system,sans-serif;font-size:11px;color:#5d6f6d;margin-top:5px">Kept across all six cases — this book does not reset when you close a file.</div>';
  if(!ws.length){
    html+='<p style="font-family:-apple-system,sans-serif;font-size:12.5px;color:#7d918f;line-height:1.8;margin:12px 0 0">Nothing yet. Click any word in the room text — the ones with a dotted underline — and it lands here with its pronunciation.</p>';
  }
  ws.forEach(function(w){
    var h=dictFind(w), dd=h?h.d:null;
    var ipa=(dd&&dd[0])?'/'+dd[0]+'/':''; var zh=dd?dd[1]:'常用词';
    html+='<div style="display:flex;align-items:baseline;gap:10px;padding:7px 0;border-bottom:1px solid #16241f">'+
      '<span style="font-family:ui-monospace,Menlo,monospace;font-size:13px;color:#d8e6e2;min-width:120px">'+w+'</span>'+
      '<span style="font-family:ui-monospace,Menlo,monospace;font-size:11px;color:#6f8f8a;min-width:120px">'+ipa+'</span>'+
      '<details style="font-size:12px;color:#a9c0bb;flex:1"><summary style="cursor:pointer">回忆词义 · 核对</summary>'+zh+'</details>'+
      '<button data-say="'+w+'" style="background:none;border:0;color:#3fd2c0;font-size:13px;cursor:pointer;padding:0 2px">🔊</button></div>';
  });
  html+='<div style="display:flex;justify-content:space-between;align-items:center;margin-top:14px">'+
    '<span style="font-family:-apple-system,sans-serif;font-size:11px;color:#5d6f6d">先读英文，说出它在线索里的意思，再点开核对。</span>'+
    '<button id="wbClose" style="font-family:ui-monospace,Menlo,monospace;font-size:10px;letter-spacing:.18em;color:#8fbf7a;background:none;border:1px solid #2b3d2f;border-radius:4px;padding:6px 12px;cursor:pointer">CLOSE</button></div>';
  d.innerHTML=html;
  document.body.appendChild(d);
  d.addEventListener("click",function(ev){
    var t=ev.target;
    if(t.id==="wbClose"||t===d){d.parentNode.removeChild(d);return;}
    var sw=t.getAttribute&&t.getAttribute("data-say");
    if(sw){ev.stopPropagation();say(sw);}
  });
}
function lookup(word,e){
  var hit=dictFind(word);
  var d=hit?hit.d:null;
  var ipa=(d&&d[0])?d[0]:null;
  var zh=d?d[1]:"常用词 · 未单独收录";
  pop.innerHTML='<div class="pw">'+word+'<button id="spkBtn" title="say it" style="background:none;border:0;color:#3fd2c0;font-size:12px;cursor:pointer;padding:0 0 0 8px">🔊</button></div>'+
    (ipa?'<div class="pi">/'+ipa+'/</div>':'')+
    '<div class="pm">'+zh+'</div>'+
    (hit&&hit.base!==word?'<div class="pn">原形 '+hit.base+'</div>':'')+
    (d?'<div class="pn">已收进生词本</div>':'');
  pop.classList.remove("hidden");
  var sb=pop.querySelector("#spkBtn");
  if(sb)sb.onclick=function(ev){ev.stopPropagation();say(word)};
  var r=pop.getBoundingClientRect();
  var x=Math.min(Math.max(8,e.clientX-r.width/2),innerWidth-r.width-8);
  var y=e.clientY-r.height-14; if(y<60)y=e.clientY+18;
  pop.style.left=x+"px"; pop.style.top=y+"px";
  if(d&&!S.vocab[word]){
    S.vocab[word]=1;
    if(!WORDBOOK[word]){
      WORDBOOK[word]=1;
      try{localStorage.setItem(bookStoreKey,JSON.stringify(Object.keys(WORDBOOK)))}catch(e){}
    }
    var sp=document.querySelectorAll('.w[data-w="'+word+'"]');
    for(var i=0;i<sp.length;i++)sp[i].classList.add("got");
    $("#vocabN").textContent=Object.keys(WORDBOOK).length;
  }
}
document.addEventListener("click",function(){pop.classList.add("hidden")});
/* ============ close-up viewer (zoom + pan) ============ */
var VW={s:1,tx:0,ty:0,drag:null,pinch:null};
function openViewer(src){
  var old=document.getElementById("lb"); if(old)old.parentNode.removeChild(old);
  var d=document.createElement("div"); d.id="lb";
  var img=document.createElement("img"); img.src=src; img.alt="close-up";
  img.setAttribute("draggable","false");
  d.appendChild(img);
  var bar=document.createElement("div"); bar.className="lbbar";
  bar.innerHTML='<button data-vw="out">－</button><button data-vw="in">＋</button>'+
                '<button data-vw="reset">1:1</button><button data-vw="close">✕</button>';
  d.appendChild(bar);
  var tip=document.createElement("div"); tip.className="lbtip";
  tip.textContent="drag to pan · scroll or pinch to zoom · 拖动平移，滚轮或双指缩放";
  d.appendChild(tip);
  document.body.appendChild(d);
  VW={s:1,tx:0,ty:0,drag:null,pinch:null};
  function paint(){ img.style.transform="translate("+VW.tx+"px,"+VW.ty+"px) scale("+VW.s+")"; }
  function set(s,tx,ty){ VW.s=Math.min(7,Math.max(1,s)); VW.tx=tx; VW.ty=ty; paint(); }
  function close(){ d.parentNode&&d.parentNode.removeChild(d); }
  bar.addEventListener("pointerdown",function(ev){ev.stopPropagation()});
  bar.addEventListener("click",function(ev){
    ev.stopPropagation();
    var a=ev.target.getAttribute&&ev.target.getAttribute("data-vw"); if(!a)return;
    if(a==="close")close();
    else if(a==="in")set(VW.s*1.35,VW.tx,VW.ty);
    else if(a==="out")set(VW.s/1.35,VW.tx,VW.ty);
    else if(a==="reset")set(1,0,0);
  });
  d.addEventListener("wheel",function(ev){
    ev.preventDefault();
    set(VW.s*(1-ev.deltaY*0.0016),VW.tx,VW.ty);
  },{passive:false});
  d.addEventListener("dblclick",function(ev){
    ev.preventDefault(); ev.stopPropagation();
    if(VW.s>1.2)set(1,0,0); else set(2.4,0,0);
  });
  d.addEventListener("pointerdown",function(ev){
    if(ev.target!==img)return;
    VW.drag={x:ev.clientX,y:ev.clientY,tx:VW.tx,ty:VW.ty,moved:0};
    try{img.setPointerCapture(ev.pointerId)}catch(err){}
  });
  d.addEventListener("pointermove",function(ev){
    if(!VW.drag||VW.pinch)return;
    var dx=ev.clientX-VW.drag.x, dy=ev.clientY-VW.drag.y;
    if(Math.abs(dx)+Math.abs(dy)>4)VW.drag.moved=1;
    VW.tx=VW.drag.tx+dx; VW.ty=VW.drag.ty+dy; paint();
  });
  d.addEventListener("pointerup",function(){
    VW.drag=null;
  });
  d.addEventListener("pointercancel",function(){VW.drag=null});
  d.addEventListener("click",function(ev){
    if(ev.target===d)close();
  });
  d.addEventListener("touchstart",function(ev){
    if(ev.touches.length===2){
      var a=ev.touches[0], b=ev.touches[1];
      VW.pinch={d:Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY),s:VW.s};
      VW.drag=null;
    }
  },{passive:true});
  d.addEventListener("touchmove",function(ev){
    if(ev.touches.length===2&&VW.pinch){
      ev.preventDefault();
      var a=ev.touches[0], b=ev.touches[1];
      var nd=Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);
      set(VW.pinch.s*(nd/(VW.pinch.d||1)),VW.tx,VW.ty);
    }
  },{passive:false});
  d.addEventListener("touchend",function(ev){
    if(ev.touches.length<2)VW.pinch=null;
  });
}
$("#objImg").addEventListener("click",function(e){
  e.stopPropagation();
  var im=this.querySelector("img"), src=im&&im.getAttribute("src");
  if(!src)return;
  openViewer(src);
});
var cardImgEl=$("#cardImg");
if(cardImgEl)cardImgEl.addEventListener("click",function(e){
  e.stopPropagation();
  if(this.getAttribute("src")&&!this.classList.contains("hidden"))openViewer(this.getAttribute("src"));
});

/* ============ people you can talk to ============ */

var TALK_U={};   /* "item|room.object" -> what a witness's own item does when you use it */

var NPCS={
 1:{c:1,name:"W. WEI",role:"NIGHT ENGINEER · THIRD FLOOR",img:IMG("n1-wei.jpg"),
  open:{en:"You're the one she shut in. I heard the door go at 00:47 and I did nothing, because a door closing at ten to one is just a door. Then I found the tube strobing and a keypad I couldn't open.",
        zh:"被关进去的是你。00:47 我听见门响，什么也没做——十二点五十关门，听起来就只是一扇门。后来我发现灯管在闪，还有一个我打不开的键盘。"},
  qs:[
   {q:"WHY ARE YOU ON THIS FLOOR?",a:"The tube's been strobing since ten. I came up at ten past one with a ballast and found a locked studio and a man on the wrong side of it.",
    az:"灯管从十点就开始闪。一点十分我拿了个镇流器上来，只看到一间锁着的播音间，和站在门外面的人。"},
   {q:"DID YOU SEE HER GO DOWN?",a:"I saw a shape on the stairs at 00:47 and I have been telling myself it was her, because the other version means I let a locked door sit for an hour.",
    az:"00:47 我看见楼梯上有个影子，我一直跟自己说那是她——因为另一种说法是，我让一扇锁着的门在楼上待了一个钟头。"},
   {q:"WHAT IS MISSING FROM THE TAPE?",a:"Thirty seconds behind the fader. I've cut tape twenty years. That's not a machine fault. A machine doesn't stop exactly where a sentence starts.",
    az:"推子后面少了三十秒。我剪了二十年带子。那不是机器故障——机器不会正好停在一句话开头的地方。"}
  ],
  press:{need:"cardlog",label:"SHOW HIM THE CARD LOG",
   a:"…00:47:02. That's not my card. Then 00:52 — that one is. So she was already five minutes gone when I stood at the glass and asked whether it was rolling. I asked a locked room a question.",
   az:"……00:47:02。那不是我的卡。然后 00:52——那条才是。也就是说，我站在玻璃前问“录上了吗”的时候，她已经走了五分钟。我是在对着一间锁着的空屋子问话。",
   clue:"weicard"},
  press2:{need2:"roster",label2:"SHOW HIM THE PUNCH CLOCK TAPE",
   a2:"…00:52, not ten past one. I have been putting a quarter of an hour between me and that door for two days, because a quarter of an hour is what makes a man look like he stood still. Take my spare card. Put it through that clock yourself and let the machine say it, not me.",
   az2:"……00:52，不是一点十分。这两天我一直在自己跟那扇门之间垫上一刻钟——因为垫上一刻钟，才像一个站着不动的人。把我的备用卡拿去，你自己去打卡钟上打一次，让机器说，不是我说。",
   clue:"weilate",hands:{id:"wcard",label:"▤ WEI'S CARD"}},
  help:{tape:"Thirty seconds are on a tape, and a tape needs a machine, and the machine needs current. Somebody took a fuse out of the panel in the rack room.",
        file:"A personnel file is never kept in a studio. It lives in the archive, through the far door of the rack room.",
        li:"A name on a page proves nothing. Put the page beside the rota on that wall and see which name was circled in ink that is still fresh."}},

 2:{c:2,name:"HESKETH",role:"NIGHT PORTER · THE EXCHANGE",img:IMG("n2-hesketh.jpg"),
  open:{en:"You're not supposed to be on this roof. Neither am I, strictly. I do a round at twelve and another at four, and in between I am where the kettle is.",
        zh:"你不该上这个屋顶。严格说我也不该。我十二点走一圈，四点再走一圈，中间我在有热水壶的地方。"},
  qs:[
   {q:"WHO CAME IN TONIGHT?",a:"One man, half past midnight, wet through, said he'd left his coat on the third floor. I let him up. That is the whole of it.",
    az:"一个人，十二点半，湿透了，说外套落在三楼。我放他上去了。就这些。"},
   {q:"WERE YOU UP HERE AT 00:47?",a:"On the roof? In this? Since half eleven. Saw nothing, heard the lines ticking, and nothing came over that parapet that didn't come by the stair.",
    az:"在这屋顶上？这种天？十一点半起就在。什么也没看见，只听见线在响；翻过那道护墙的东西，一样都没有——上来的东西只能走楼梯。"},
   {q:"CAN A CUT LINE RING?",a:"Four was cut when they sealed the switch room. Everyone in this building knows that. Cut lines don't ring, son. That is the entire point of cutting them.",
    az:"总机房封起来的时候 4 号线就剪了。这楼里人人都知道。剪断的线不会响，孩子。剪断的全部意义就在这儿。"}
  ],
  press:{need:"roofdust",label:"SHOW HIM THE UNTOUCHED BOX",
   a:"…That box hasn't been opened in years. All right. I was in the lodge with the kettle on. I never came up. Which means whatever happened on this roof tonight, nobody was standing on it to do it.",
   az:"……那只盒子好几年没开过。好吧。我在门房里烧水，我根本没上来。也就是说，今晚这屋顶上发生的事，没有一个站在屋顶上的人做过。",
   clue:"portersleep"},
  press2:{need2:"deadpair",label2:"SHOW HIM BOTH CUT ENDS",
   a2:"Both ends. Sheared, not torn — that is a tool, and a sharp one, and it was done in the rain so the copper would not throw a spark in his face. Take my torch. Put it against the joint where the rain cannot reach and tell me what colour a fresh cut is.",
   az2:"两个断头都在。是剪的，不是拉断的——那是工具，还很利，而且挑在雨里做，免得铜在他脸上打火花。拿我的手电。照到雨打不到的那个接头里，告诉我新断口是什么颜色。",
   clue:"heskgate",hands:{id:"hesktorch",label:"◍ PORTER'S TORCH"}},
  help:{voice:"A call is a sound, and sounds in this building get kept on tape. There is a cassette in that bin; the deck in the switch room will play it.",
        splice:"A dead line does not wake up on its own. In the switch room, look at where line four is joined — new copper, black tape.",
        karen:"The shift sheet on that wall has a name scratched out until the paper tore. Read what is under the scratch."}},

 3:{c:3,name:"MIRA HALLORAN",role:"THE PHOTOGRAPHER'S DAUGHTER",img:IMG("n3-mira.jpg"),
  open:{en:"You're standing where my brother used to stand. He smoked back here so the fixer wouldn't get into the paper. Thirty years, and the bricks still hold the smell.",
        zh:"你站的地方，我哥哥从前就站在这儿。他躲在后巷抽烟，怕定影液沾到相纸上。三十年过去，砖上还有那股味。"},
  qs:[
   {q:"WHY DID YOU NEVER PRINT IT?",a:"Because printing it means saying out loud what he died for. And the man who owns this roof still signs my lease.",
    az:"因为印出来，就等于把他为什么死说出口。而这个屋顶的主人，还在给我的租约签字。"},
   {q:"WHAT DID DAN SEE?",a:"He came down at four with a strip still wet and said, 'the landlord is carrying the box out himself.' Then he went back up for the negative. He did not come down again.",
    az:"四点他下来，手里那卷还是湿的，说：“房东自己把箱子搬出去了。”然后他上楼取底片。再没下来。"},
   {q:"WHO ELSE HAD A KEY?",a:"Tommy had the shop, I had the front. The back door was bolted from inside, always. Except the year it wasn't.",
    az:"店堂的钥匙在 Tommy 手里，前门在我这儿。后门一直是从里面闩着的。除了那一年。"}
  ],
  press:{need:"hasp",label:"SHOW HER THE NEW HASP",
   a:"That is not mine. I haven't put a screw in that door in thirty years. Somebody has been locking it from the street side — and not to keep the rain out.",
   az:"那不是我的。三十年我没在那扇门上拧过一颗螺丝。有人一直在从街那一面把它锁上——不是为了挡雨。",
   clue:"mirahasp"},
  press2:{need2:"wheeltracks",label2:"SHOW HER THE WHEEL TRACKS",
   a2:"A barrow. Two wheels, one of them soft, and it went out of my alley at four in the morning with a weight on it. Thirty years I have swept that yard, I know every wheel in it. Here is my key. It will not turn that hasp any more, and I want you to see that with your own hands.",
   az2:"一辆手推车。两个轮子，其中一个偏软，凌晨四点推着我的巷子出去了，上面压着东西。那院子我扫了三十年，每个轮子我都认得。这是我的钥匙。它现在转不动那把搭扣了——我要你亲手试一试。",
   clue:"mirabolt",hands:{id:"mirakey",label:"◍ MIRA'S KEY"}},
  help:{frame:"The strip in the envelope marked DO NOT PRINT is the only thing in this shop nobody wanted seen. It goes in the enlarger's carrier.",
        watcher:"Look at the print in the fixer with the red lamp on, and look at the street behind the shop — not at the door.",
        kessler:"The rent ledger is upstairs. Every line in it is his, in cash, up to the week of the fire."}},

 4:{c:4,name:"LENA VOSS",role:"JOURNALIST · IN THE MAIL VAN",img:IMG("n4-lena.jpg"),
  open:{en:"Don't shout. I climbed in here when the wheels started again, to see what a man chains up and then reports as a train that never stopped. You came out of the sleeping car — sit down before the conductor does his round.",
        zh:"别喊。车轮重新转起来的时候我爬进来的，想看看一个人锁上什么东西，又向上面报告这趟车从没停过。你是从卧铺车厢出来的——坐下，趁列车员还没巡查到这节。"},
  qs:[
   {q:"WHO WERE YOU MEETING?",a:"Brandt. He had the manifests for the hearing — the ones with two sets of weights on the same van. I was going to put him on a train going the other way at Falken.",
    az:"Brandt。他手里有听证会要用的货运单——同一节车两套重量。我本来要在 Falken 把他送上反方向的车。"},
   {q:"DID THE TRAIN STOP?",a:"It stopped. I was awake, I felt it, and I heard the mail van door. Four minutes, then the wheels again. In the morning the report said we never stopped at all.",
    az:"停了。我醒着，我感觉得到，还听见邮包车的门。四分钟，然后车轮又响了。早上那份报告说，我们根本没停过。"},
   {q:"WHAT IS IN THE NOTEBOOK?",a:"Times. I write times for a living. 02:14 brake, 02:18 release, and a man going past my door in the dark with the van key in his hand.",
    az:"时间。我靠记时间吃饭。02:14 制动，02:18 松开；还有一个在黑里从我门口过去的人，手里拿着邮包车的钥匙。"}
  ],
  press:{need:"tacho",label:"SHOW HER THE TACHOGRAPH",
   a:"There. In a machine's hand. Not mine, not a lawyer's — in ink, at 02:14. Whatever he tells the hearing, this paper was never persuaded to say it.",
   az:"在这儿。在机器手里。不是我的字，也不是律师的字——是墨，是 02:14。他到了听证会上怎么说都好，这张纸从来没被说服过。",
   clue:"lenatacho"},
  press2:{need2:"wedge",label2:"SHOW HER THE WOODEN WEDGE",
   a2:"A wedge under the brake pedal. That is not a fault, that is a hand. Here — page eleven of the manifest, torn out before it ever reached me. Put it against the sacks on that shelf and see whether the numbers agree with the bags or with the paper.",
   az2:"制动踏板下面垫着一块木楔。那不是故障，那是一只手。给——运单第十一页，在到我手里之前就被撕下来了。把它拿到那排麻袋前面比一比，看数字对得上袋子，还是只对得上纸。",
   clue:"lenabag",hands:{id:"lenapage",label:"◧ MANIFEST PAGE"}},
  help:{stop:"Your times need a machine's times. The tachograph in the cab writes what the brake did, in ink, and a machine does not go to a hearing.",
        seal:"Read the number on the lead seal and the number on the manifest. One digit apart — and only one of them was written before the door closed.",
        wire:"A telegram is thin paper and it does not belong on a desk. It is in the case a witness was carrying."}},

 5:{c:5,name:"ILYA SOKOLOV",role:"GARDENER · THE GLASSHOUSE",img:IMG("n5-ilya.jpg"),
  open:{en:"You are in my boiler house at midnight. Either you are the trust, or you are the police. You don't look like either, which is worse.",
        zh:"午夜你站在我的锅炉房里。你要么是信托的人，要么是警察。你哪个都不像，这更麻烦。"},
  qs:[
   {q:"WHO FIRES THIS BOILER?",a:"I do. Six in the morning, six at night. Not eleven. I came at eleven and the door had been opened since I banked it — the hook was warm where a hand had turned it.",
    az:"我。早上六点，晚上六点。不是十一点。十一点我来的时候，炉门在我压火之后被人开过——钩子上还有手刚握过的温度。"},
   {q:"WHAT DID YOU FIND IN THE ORCHID?",a:"Two plants. Wire at the collar, dye at the root. She wanted a species and the doctor wanted a fee, so they made one out of two and put a name on it.",
    az:"两株。颈部有铁丝，根上染了色。她想要一个新物种，医生想要一笔钱，于是两株做成了一株，还起了名字。"},
   {q:"WHY DIDN'T YOU TELL THE TRUSTEES?",a:"Because I sleep in the bothy, the bothy is on their land, and a gardener who accuses a widow is a gardener looking for work.",
    az:"因为我睡在工棚里，工棚是他们的地；一个指控寡妇的园丁，就是在找下一份工作。"}
  ],
  press:{need:"ash",label:"SHOW HIM THE SEED PACKET",
   a:"Digitalis. Out of my own seed drawer — the one I keep locked, because foxglove stops a heart and I am not a fool. She had the key to that drawer. She had the key to everything in this house.",
   az:"洋地黄。从我自己的种子抽屉里拿的——那抽屉我锁着，因为毛地黄能停一颗心，我不是傻子。那抽屉的钥匙在她手里。这间屋子里所有钥匙都在她手里。",
   clue:"ilyaash"},
  press2:{need2:"stoke",label2:"SHOW HIM THE WET GLOVE",
   a2:"One glove, wet through, and the other one gone. I banked that fire at six and it was still banked at eleven — until somebody opened the door and let it up, and stood close enough to soak a cuff. Take it. An ash pan keeps what a hand drops.",
   az2:"一只手套，湿透，另一只没了。六点我压过火，十一点还是压着的——除非有人开了炉门让它烧起来，还站得够近，把袖口弄湿了。拿去。灰盘会替人收着掉下来的东西。",
   clue:"ilyahook",hands:{id:"ilyaglove",label:"◍ OIL GLOVE"}},
  help:{dose:"The poison register counts the draws, not the excuses. Three times, and only one of them written down as a flower bed.",
        heart:"A death certificate signed at 23:40 for a man found after midnight. Read the hour, then read whose hand is under it.",
        penhale:"Her name is the last line of that register, and there is a deed behind the bottle in that cabinet with the same name on it."}},

 6:{c:6,name:"RECTOR AMBROSE",role:"RECTOR · ST MARY'S",img:IMG("n6-ambrose.jpg"),
  open:{en:"You have come in from the tower. Then you have seen the rope, and you will want to know why I wrote a name in the register at twenty past eleven and never went near that stair.",
        zh:"你是从钟楼那边进来的。那你看见那根绳了，也会想知道：为什么我十一点二十就在登记簿上写了名字，却一步没上那道楼梯。"},
  qs:[
   {q:"WHERE WERE YOU AT 11:40?",a:"In this room, with two churchwardens, arguing about a roof I cannot afford to mend. That argument is my alibi and my shame, in that order.",
    az:"在这间屋里，和两位堂区委员争论一个我修不起的屋顶。那场争论是我的不在场证明，也是我的耻辱——顺序就是这样。"},
   {q:"WHY IS THE HOUR BLANK?",a:"Because at twenty past eleven he was missing and not dead. A priest may write a name before the fact. He may not write an hour he did not witness.",
    az:"因为十一点二十，他是失踪，不是死亡。神父可以在事定之前写下名字，但不能写下一个他没亲眼见过的时辰。"},
   {q:"WHO KEEPS THE TOWER KEY?",a:"The verger. Hale. Twenty-two years and never once lost it. Ask him what the lead was worth, and watch which question he answers first.",
    az:"司事，Hale。二十二年，一次没丢过。你去问他那些铅皮值多少钱，然后看他先回答哪个问题。"}
  ],
  press:{need:"typeset",label:"SHOW HIM THE SET PAGE",
   a:"…Page four. Set at twenty past eleven. 'The bell rang twice at midnight.' I proofed this sheet at six this morning. I read it and I did not see it. The magazine went to press with the murder already set in type.",
   az:"……第四页。十一点二十排的。“午夜钟响两次。”今天早上六点我校对过这一版。我读过，却没看见。这本堂刊付印的时候，谋杀已经排进字里了。",
   clue:"ambrosepage"},
  press2:{need2:"keyreg",label2:"SHOW HIM THE KEY REGISTER",
   a2:"Hook nine. Out at evensong, in at half past midnight — and the hand that wrote both lines is the verger's. Twenty-two years of that book and this is the first entry in it that is a lie. Take the tag off the empty hook. Hold it up to the board and count which shadow is missing.",
   az2:"九号钩。晚祷时借出，半夜半点还回——两行都是司事的字。这本簿子二十二年，这是第一行假话。把那块空钩上的牌子拿去，举到钥匙板前面，数一数少的是哪一道影子。",
   clue:"ambkey",hands:{id:"ambtag",label:"▤ EMPTY TAG"}},
  help:{bell:"Stand under the bell and look at the lip, then at the year cast into its waist. Both of them are evidence and neither of them is mine.",
        clock:"The works stopped at 12:04 with the pinion bent. The ringers' book will tell you what that bell was supposed to do at midnight.",
        hale:"The chest wants the year on the bell. Inside it, a man has been selling this tower by the foot."}},

 ida:{c:1,name:"IDA",role:"NIGHT DESK · LINE 4",img:"",
  open:{en:"Night desk. I am the only thing on it, and I have been listening to that handset lie down on the desk for an hour. Every button dead but one, and the one that is lit is line four — cut in 2004. So either you are holding a dead phone, or somebody up there wants me to hear them.",
        zh:"值班台。就我一个人，我听那只听筒在桌上躺了一个钟头。按键全灭，只有一个是亮的：4 号线，2004 年就剪了。所以要么你手里是一只死电话，要么楼上有人想让我听见。"},
  qs:[
   {q:"DID LINE 4 RING TONIGHT?",a:"At 00:47 it lit and stayed lit until 00:51, then the line went dark again. I logged it, because a dead line that lights is not a fault. It is a person.",
    az:"00:47 它亮了，一直亮到 00:51，然后线又黑了。我记下来了——一条死线亮起来不是故障，是人。"},
   {q:"WHO ELSE HAS A KEY TO THIS FLOOR?",a:"The engineer, the host on shift, and the cleaner who comes at five. Nobody else, and nobody signs for the card they carry. That is the whole of the security in this building.",
    az:"工程师、当班主持人，还有五点来的清洁工。别人没有，而且谁的卡都不签。这栋楼的安保就这些。"}
  ],
  press:{need:"voice",label:"HOLD THE HANDSET UP TO THE SPEAKER",
   a:"…That is the monitor channel. That is a man telling somebody to pull three down, and then a fader, and then nothing. I know every voice in this building at three in the morning. That one is not on the roster.",
   az:"……那是监听通道。一个男人在让人把三路拉下去，然后是推子，然后是空白。凌晨三点这楼里每个声音我都认得。那一个不在排班表上。",
   clue:"ida4"},
  help:{tape:"I log what comes down the line, not what is on a tape. Ask the man on the third floor — he keeps the machines.",
        file:"Personnel does not answer at this hour. The archive is through the far door of the rack room, and it is not locked.",
        li:"There is a rota on the studio wall. Put whatever paper you are carrying beside it and use your eyes."}}
};

function talkPortrait(N){
  return N.img?'<img src="'+N.img+'" alt="">':'<div class="tphone">☎</div>';
}
function talkHelp(N){
  var g=((CASE&&CASE.gate)||[]).filter(function(x){return !S.clues[x]});
  if(!g.length)return ["Put what you have together on the deduction board. It will tell you what still needs checking.",
    "去推理板把手上的线索放在一起。哪一步还缺依据，板上有调查方向。"];
  var L=N.help&&N.help[g[0]];
  if(!L)return ["I am not going to solve it for you. Look again at what is locked, what is wet, and what is missing its twin.",
    "我不会替你把案子破了。再看一遍：什么锁着、什么湿着、什么少了一对。"];
  return L;
}
function openTalk(key){
  var N=NPCS[key]; if(!N)return;
  if(!S.talk)S.talk={};
  var st=S.talk[key]||(S.talk[key]={asked:{},pressed:false,p2:false});
  if(st.p2===undefined)st.p2=false;

  var old=document.getElementById("talk"); if(old)old.parentNode.removeChild(old);
  var d=document.createElement("div"); d.id="talk"; d.className="overlay";
  var lines=[[N.open.en,N.open.zh]];
  N.qs.forEach(function(q,i){ if(st.asked[i])lines.push([q.a,q.az]); });
  if(st.pressed&&N.press)lines.push([N.press.a,N.press.az]);
  if(st.p2&&N.press2)lines.push([N.press2.a2,N.press2.az2]);

  function presses(){ var n=0; if(st.pressed)n++; if(st.p2)n++; return n; }
  function render(){
    var pmax=N.press2?2:1;
    var h='<div class="talkbox"><div class="tleft">'+talkPortrait(N)+
      '<div><div class="tname">'+N.name+'</div><div class="trole">'+N.role+'</div></div></div>'+
      '<div class="tright"><div class="tlog">';
    lines.forEach(function(l){ h+='<p class="tline">'+l[0]+'<em>'+l[1]+'</em></p>'; });
    h+='</div><div class="tqs">';
    N.qs.forEach(function(q,i){
      var done=st.asked[i];
      h+='<button class="tq'+(done?" done":"")+'" data-q="'+i+'">'+(done?"✓ ":"› ")+q.q+'</button>';
    });
    if(N.press&&!st.pressed){
      if(S.clues[N.press.need])h+='<button class="tq press" data-p="1">⚑ '+N.press.label+'</button>';
      else h+='<div class="thint">There is a paper in this case that would make him answer to that. You have not found it yet.</div>';
    }
    if(N.press&&st.pressed&&N.press2&&!st.p2){
      if(S.clues[N.press2.need2])h+='<button class="tq press2" data-p="2">⚑ '+N.press2.label2+'</button>';
      else h+='<div class="thint">He has given you half of it. There is one more thing in these rooms, and he is waiting to see whether you are carrying it.</div>';
    }
    if(Object.keys(st.asked).length>=N.qs.length)
      h+='<button class="tq help" data-h="1">? WHAT AM I MISSING</button>';
    h+='</div><div class="tfoot"><span class="tcount">'+Object.keys(st.asked).length+' / '+N.qs.length+' ASKED · '+presses()+' / '+pmax+' PRESSED</span>'+
      '<button class="ghost" id="talkClose">✕ LEAVE</button></div></div></div>';
    d.innerHTML=h;
    var lg=d.querySelector(".tlog"); if(lg)lg.scrollTop=lg.scrollHeight;
  }
  render();
  document.body.appendChild(d);
  d.addEventListener("click",function(ev){
    var t=ev.target;
    if(t.id==="talkClose"||t===d){ d.parentNode.removeChild(d); return; }
    var qi=t.getAttribute&&t.getAttribute("data-q");
    if(qi!==null&&qi!==undefined&&qi!==""){
      var q=N.qs[+qi]; if(!q||st.asked[qi])return;
      st.asked[qi]=1; lines.push([q.a,q.az]);
      if(q.clue)addClue(q.clue);
      sfx("pick"); render(); return;
    }
    if(t.getAttribute&&t.getAttribute("data-h")){
      lines.push(talkHelp(N)); sfx("pick"); render(); return;
    }
    var pi=t.getAttribute&&t.getAttribute("data-p");
    if(pi==="1"&&!st.pressed&&N.press){
      st.pressed=1; lines.push([N.press.a,N.press.az]);
      if(N.press.clue)addClue(N.press.clue);
      if(N.press.hands){addItem(N.press.hands);note("HE GIVES YOU SOMETHING · it is in your pockets");}
      sfx("good"); dismissTip(); render(); return;
    }
    if(pi==="2"&&st.pressed&&!st.p2&&N.press2){
      st.p2=1; lines.push([N.press2.a2,N.press2.az2]);
      if(N.press2.clue)addClue(N.press2.clue);
      if(N.press2.hands){addItem(N.press2.hands);note("HE GIVES YOU SOMETHING · it is in your pockets");}
      sfx("good"); dismissTip(); render(); return;
    }
  });
}
function dismissTip(){}

/* ============ rooms ============ */

function showText(name,en,zh){
  $("#caseBrief").classList.add("hidden");
  objName.textContent=name; paint(objText,en);
  objZh.textContent=zh; objZh.classList.toggle("hidden",!S.zh);
  pop.classList.add("hidden");
  setObjImg(null);
}
function setObjImg(src){
  var box=$("#objImg");
  if(!box)return;
  var im=box.querySelector("img");
  if(!src){box.classList.add("hidden"); im.removeAttribute("src"); return;}
  im.src=src; box.classList.remove("hidden");
}

$("#spotBack").onclick=function(){ $("#spotPicker").close(); };
function chooseHotspot(o,e){
  var hits=e.detail ? document.elementsFromPoint(e.clientX,e.clientY).filter(function(el){
    return el.classList.contains("hs");
  }) : [];
  if(hits.length<2){openObj(o);return;}
  showSpotChoices(hits,"要查看哪件东西？");
}
function showSpotChoices(hits,title){
  var picker=$("#spotPicker"), choices=$("#spotChoices");
  $("#spotTitle").textContent=title;
  choices.textContent="";
  hits.forEach(function(el){
    var b=document.createElement("button");
    b.type="button";
    var seen=el.classList.contains("seen");
    b.textContent=(seen?"✓ ":"")+el.title;
    b.classList.toggle("spot-seen",seen);
    b.onclick=function(){picker.close();el.click();};
    choices.appendChild(b);
  });
  picker.showModal();
}
$("#surveyBtn").onclick=function(){
  showSpotChoices(document.querySelectorAll("#hsLayer .hs"),S.armed?"把道具用在哪里？":"现场有哪些物件？");
};
function updateRoomCount(){
  var spots=ROOMS[S.room].hs;
  var seen=spots.filter(function(o){return S.log[S.room+"."+o.id]}).length;
  $("#roomCount").textContent=S.armed?"选择使用目标":"已查看 "+seen+" / "+spots.length+" 处";
  $("#cancelUse").classList.toggle("hidden",!S.armed);
}
function renderRoom(id){
  S.room=id;
  if(!S.roomsSeen)S.roomsSeen={};
  S.roomsSeen[id]=1;
  stopAll();
  var R=ROOMS[id];
  var img=$("#sceneImg");
  img.onload=null;
  img.alt=R.tag;
  img.src=R.img;
  $("#roomTag").textContent=R.tag;
  var L=$("#hsLayer"); L.innerHTML="";
  R.hs.forEach(function(o){
    var d=document.createElement("button");
    d.type="button"; d.setAttribute("aria-label",o.name);
    d.className="hs"+(S.seen[id+"."+o.id]?" seen":"");
    d.id="hs-"+o.id;
    d.title=o.name;
    d.style.left=o.x+"%"; d.style.top=o.y+"%";
    d.style.width=o.w+"%"; d.style.height=o.h+"%";
    d.addEventListener("click",function(e){e.stopPropagation();chooseHotspot(o,e)});
    L.appendChild(d);
  });
  S.sel=null; $("#padBtn").classList.add("hidden"); $("#caseBtn").classList.add("hidden");
  disarm(true);
  showText(R.tag.split("·")[1].trim(),R.intro.en,R.intro.zh);
  clearEvidenceFlash();
  updateRoomCount();
  var newRoom=id===CASE.start&&!Object.keys(S.log).length;
  var first=CASE.id===1&&newRoom;
  $("#startLead").classList.toggle("hidden",!first);
  if(newRoom){
    $("#caseBrief").textContent=CASE_BRIEFS[CASE.id].hook;
    $("#caseBrief").classList.remove("hidden");
  }
  if(first){
    $("#hs-clock").classList.add("lead");
    note("点英文单词查词，点「中文」看翻译。");
  }else note("");
  renderGoal();
}
$("#startLead").onclick=function(){$("#hs-clock").click()};
function goRoom(id){
  if(S.done)return;
  renderRoom(id);
  window.scrollTo(0,0);
}

function logObj(o,room){
  room=room||S.room;
  if(!S.log)S.log={};
  var k=room+"."+o.id;
  if(!S.log[k])S.log[k]={room:room,id:o.id,name:o.name,en:o.en,zh:o.zh};
  if(o.clue||/^(clock|cabinet|shelf|drawer|board)$/.test(o.id))S.log[k].clue=1;
}
function openObj(o){
  if(S.armed){useOn(S.armed,o);return;}
  S.sel=o;
  logObj(o);
  updateRoomCount();
  $("#startLead").classList.add("hidden");
  var lead=$("#hsLayer .lead"); if(lead)lead.classList.remove("lead");
  clearEvidenceFlash();
  note("");
  if(o.talk){
    openTalk(o.talk);
    if(!S.seen[S.room+"."+o.id]){
      S.seen[S.room+"."+o.id]=1;
      var tel=document.getElementById("hs-"+o.id); if(tel)tel.classList.add("seen");
    }
    return;
  }
  document.querySelectorAll(".hs").forEach(function(h){
    h.classList.toggle("sel",h.id==="hs-"+o.id);
  });
  showText(o.name,o.en,o.zh);
  if(o.img)setObjImg(o.img);
  $("#padBtn").classList.toggle("hidden",!o.key);
  $("#caseBtn").classList.add("hidden");

  if(o.take&&!S.seen[S.room+"."+o.id]&&S.items.indexOf(o.take.id)<0){
    var firstPick=S.items.length===0;
    addItem(o.take); sfx("pick"); note("TAKEN · "+o.take.label.replace(/^[^A-Z]+/,""));
    if(firstPick)note("道具已放入口袋。点它查看，或选择使用。");
  }
  if(o.clue){
    (Array.isArray(o.clue)?o.clue:[o.clue]).forEach(function(c){addClue(c)});
  }
  if(CASE.id===1&&S.room==="studio"&&o.id==="clock")addClue("clock");
  if(o.id==="cabinet"&&S.items.indexOf("page")>=0)addClue("page");
  if(o.id==="shelf")addClue("shelf");
  if(o.id==="drawer"&&S.items.indexOf("photo")>=0)addClue("file");
  if(o.act==="board")boardCheck();
  if(!S.seen[S.room+"."+o.id]){
    S.seen[S.room+"."+o.id]=1;
    var el=document.getElementById("hs-"+o.id); if(el)el.classList.add("seen");
  }
  if(o.enter&&!o.key){
    if(o.needPower&&!S.flags.power){hatchDark();return}
    goRoom(o.enter);
  }
}
function hatchDark(){
  showText("THE FLOOR HATCH",
    "The hatch is bolted and the crawlspace under it is black. Nothing down there has power, and you are not going in blind.",
    "检修口用螺栓固定，下面的爬行空间一片漆黑。那儿没通电，你不会摸黑下去。");
  setObjImg(IMG("z-hatch.jpg"));
  note("No light under the hatch.");
}

/* ============ sound ============ */
var AU={on:true,generation:0,ctx:null,voices:[],tape:false,skip:null,hiss:null,iv:null,tmr:null};

function actx(){
  if(!AU.ctx){
    var C=window.AudioContext||window.webkitAudioContext;
    if(C){try{AU.ctx=new C()}catch(e){}}
  }
  if(AU.ctx&&AU.ctx.state==="suspended"){AU.ctx.resume()}
  return AU.ctx;
}
function sfx(kind){
  if(!AU.on)return;
  var c=actx(); if(!c)return;
  var t=c.currentTime;
  function tone(f,dur,type,vol,f2){
    var o=c.createOscillator(),g=c.createGain();
    o.type=type||"sine"; o.frequency.setValueAtTime(f,t);
    if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+dur);
    g.gain.setValueAtTime(0.0001,t);
    g.gain.linearRampToValueAtTime(vol,t+0.006);
    g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
    o.connect(g); g.connect(c.destination);
    o.start(t); o.stop(t+dur+0.03);
  }
  function noise(dur,vol,hz){
    var n=Math.floor(c.sampleRate*dur), b=c.createBuffer(1,n,c.sampleRate), d=b.getChannelData(0);
    for(var i=0;i<n;i++){d[i]=(Math.random()*2-1)*Math.pow(1-i/n,2.4)}
    var s=c.createBufferSource(); s.buffer=b;
    var f=c.createBiquadFilter(); f.type="lowpass"; f.frequency.value=hz||900;
    var g=c.createGain(); g.gain.value=vol;
    s.connect(f); f.connect(g); g.connect(c.destination); s.start(t);
  }
  if(kind==="key")tone(1280,0.05,"square",0.06);
  else if(kind==="fader"){noise(0.1,0.28,1500); tone(150,0.09,"sine",0.1)}
  else if(kind==="bad")tone(220,0.28,"sawtooth",0.085,110);
  else if(kind==="good"){tone(780,0.1,"sine",0.1); setTimeout(function(){tone(1060,0.18,"sine",0.09)},110)}
  else if(kind==="relay"){noise(0.16,0.3,760); tone(68,0.32,"sine",0.16)}
  else if(kind==="open"){noise(0.55,0.2,520); tone(88,0.6,"sine",0.13)}
  else if(kind==="pick"){noise(0.09,0.16,2600); tone(520,0.06,"sine",0.05)}
}

function gameAudio(src){
  var audio=new Audio();
  audio.src=src;
  return audio;
}
function audioLater(fn,ms){
  var generation=AU.generation;
  setTimeout(function(){if(generation===AU.generation)fn()},ms);
}
function voice(id,vol,after){
  if(!AU.on){if(after)audioLater(after,250);return null}
  var generation=AU.generation, finished=false;
  var a=gameAudio("audio/"+id+".mp3");
  a.volume=vol==null?0.95:vol;
  AU.voices.push(a);
  function finish(){
    if(finished)return;
    finished=true;
    AU.voices=AU.voices.filter(function(v){return v!==a});
    if(after&&generation===AU.generation)audioLater(after,60);
  }
  a.addEventListener("ended",finish);
  a.addEventListener("error",finish);
  var p=a.play();
  if(p&&p.catch)p.catch(finish);
  return a;
}
function endHiss(){
  if(AU.tmr){clearTimeout(AU.tmr);AU.tmr=null}
  if(AU.iv){clearInterval(AU.iv);AU.iv=null}
  if(AU.hiss){try{AU.hiss.pause()}catch(e){};AU.hiss=null}
  var sb=document.getElementById("skipBtn"); if(sb&&sb.parentNode)sb.parentNode.removeChild(sb);
  $("#statusNote").classList.remove("skip");
  AU.skip=null;
}
function stopAll(){
  AU.generation++;
  endHiss();
  AU.voices.forEach(function(a){try{a.pause()}catch(e){}});
  AU.voices=[]; AU.tape=false;
}
function playHiss(sec,after){
  endHiss();
  var done=false;
  function fin(){ if(done)return; done=true; endHiss(); if(after)after(); }
  var btns=document.querySelector(".sheet-btns");
  if(btns&&!document.getElementById("skipBtn")){
    var sb=document.createElement("button");
    sb.id="skipBtn"; sb.className="ghost"; sb.textContent="▸▸ SKIP";
    sb.onclick=function(e){e.stopPropagation();fin()};
    btns.appendChild(sb);
  }
  if(!AU.on){ AU.tmr=setTimeout(fin,600); return; }
  AU.hiss=gameAudio("audio/hiss.mp3"); AU.hiss.loop=true; AU.hiss.volume=0.5;
  var p=AU.hiss.play(); if(p&&p.catch)p.catch(function(){});
  var left=sec;
  note("▮ TAPE ROLLING · "+left+" s");
  AU.iv=setInterval(function(){
    left--;
    if(left>0)note("▮ TAPE ROLLING · "+left+" s");
  },1000);
  AU.tmr=setTimeout(fin,sec*1000);
  AU.skip=fin;
  $("#statusNote").classList.add("skip");
}
function tapeEnds(){
  AU.tape=false;
  $("#statusNote").classList.remove("skip");
  [0,1,2,3].forEach(function(i){audioLater(function(){sfx("key")},i*280)});
  audioLater(function(){
    note("TAPE ENDS · four digits, too fast to count");
    toast("00:47 · THE TAPE ENDS");
  },4*280+160);
}
function playTape(){
  stopAll(); AU.tape=true;
  note("TAPE · 00:47 · PLAYING");
  voice("shenli-cut",0.95,function(){
    audioLater(function(){
      sfx("fader");
      audioLater(function(){
        voice("wei-glass",0.9,function(){
          audioLater(function(){
            playHiss(30,function(){
              $("#statusNote").classList.remove("skip");
              tapeEnds();
            });
          },520);
        });
      },760);
    },420);
  });
}
$("#sndBtn").addEventListener("click",function(e){
  e.stopPropagation();
  AU.on=!AU.on;
  this.textContent=AU.on?"🔊":"🔇";
  if(!AU.on){stopAll();note("SOUND OFF");$("#statusNote").classList.remove("skip")}
  else{sleep();note("SOUND ON")}
});
function sleep(){try{actx()}catch(e){}}
$("#statusNote").addEventListener("click",function(){
  if(AU.skip){AU.skip();$("#statusNote").classList.remove("skip")}
});
/* 首次真实交互时唤醒音频（iOS / Safari 需要手势） */
document.addEventListener("pointerdown",function(){try{actx()}catch(e){}},{once:true});
["click","keydown"].forEach(function(ev){
  document.addEventListener(ev,function(){try{actx()}catch(e){}},{once:true});
});

/* ============ clues ============ */
var CLUES={
 clock:["THE CLOCK","Stopped at 00:47, second hand dead.","墙钟停在 00:47，秒针不动。"],
 page:["THE TORN PAGE","00:46 S. LI handover. 00:47 channel three out. 00:51 smudged.","00:46 S. LI 交班；00:47 三路断；00:51 被蹭花。"],
 li:["S. LI","The name circled in fresh red ink is the name on the page.","被新红笔圈出的名字，就是纸上那个。"],
 voice:["THE MONITOR VOICE","“Pull three down. If anyone asks, the tape jammed.”","“把三路拉下去。有人问就说磁带卡了。”"],
 shelf:["THE EMPTY SLOT","The 00:47 slot on the shelf is empty. The tape was taken from here.","架上 00:47 那格空着，带子是从这儿拿走的。"],
 power:["POWER","The fuse seats, a relay closes, and the rack room wakes up.","保险丝就位，继电器闭合，设备间醒了。"],
 tape:["THE MISSING THIRTY SECONDS","Shen Li is speaking. A fader slides; the on-air signal cuts, but the room microphone keeps recording.","沈黎还在说话。推子滑下，直播信号断了，室内话筒却还在录。"],
 fader:["THE CHANNEL-THREE FADER","Channel three is all the way down. This fader only cuts the broadcast. The room recorder has a separate feed.","三路推子被拉到底。它只切断直播，室内录音机走的是另一条线路。"],
 file:["THE PERSONNEL FILE","Shen Li, host, six years. Staff pass: 1194. Shift ended 00:46. No signature.","沈黎，主持人，六年。工牌编号 1194。00:46 交班，未签名。"]
};
var freshEvidence=[];
function clearEvidenceFlash(){
  freshEvidence=[];
  $("#evidenceFlash").classList.add("hidden");
}
function addClue(id){
  if(!CLUES[id]||S.clues[id])return;
  S.clues[id]=1; renderGoal();
  freshEvidence.push(CLUES[id][0]);
  var flash=$("#evidenceFlash");
  var critical=CASE.inference.rules.some(function(rule){
    return rule.pairs.some(function(pair){return pair.indexOf(id)>=0});
  });
  flash.textContent=(critical?"关键证据入卷":"线索已入卷")+" · "+freshEvidence.join(" / ");
  flash.classList.remove("hidden","new");
  void flash.offsetWidth;
  flash.classList.add("new");
  if(document.getElementById("talk"))toast(flash.textContent);
}
function renderNotes(){
  var box=$("#noteList"); box.innerHTML="";
  var keys=Object.keys(CLUES).filter(function(k){return S.clues[k]});
  var logKeys=Object.keys(S.log||{});
  var total=0;
  Object.keys(ROOMS).forEach(function(r){ total+=(ROOMS[r].hs||[]).length; });
  var head=document.createElement("div");
  head.className="nbhead";
  head.textContent="EVIDENCE BOOK · looked at "+logKeys.length+" of "+total+" places · "+keys.length+" clue"+(keys.length===1?"":"s")+
    "  已查 "+logKeys.length+"/"+total+" 处 · "+keys.length+" 条线索";
  box.appendChild(head);
  if(S.lastHint){
    var hb=document.createElement("div"); hb.className="nbhint";
    hb.innerHTML='<b>LAST HINT · 上次提示</b><p>'+S.lastHint+'</p>';
    box.appendChild(hb);
  }
  var board=document.createElement("button");
  board.type="button"; board.className="ghost";
  board.textContent="打开推理板 · "+deductionCount()+"/"+CASE.inference.rules.length;
  board.onclick=function(){closeNotes();openDeduction()};
  box.appendChild(board);
  if(keys.length){
    var h2=document.createElement("div");
    h2.className="nbroom";
    h2.textContent="EVIDENCE · 已收集线索"; box.appendChild(h2);
    keys.forEach(function(k){
      var c=CLUES[k];
      var w=document.createElement("div"); w.className="clue";
      w.innerHTML='<b>'+c[0]+'</b><p>'+c[1]+'</p><p class="zh">'+c[2]+'</p>';
      box.appendChild(w);
    });
  }
  var cid=(CASE&&CASE.id)||0;
  var wit=Object.keys(NPCS).filter(function(k){return NPCS[k].c===cid});
  if(wit.length){
    var tb=document.createElement("div"); tb.className="nbgate";
    tb.innerHTML='<b>TESTIMONY · 证词</b><div class="grow">'+wit.map(function(k){
      var N=NPCS[k], st=S.talk&&S.talk[k];
      var okp=st&&st.pressed;
      var txt=!st?"○ not spoken to":(st.p2?"✓✓ gave it all":(okp?"✓ pressed":"· talked, holding back"));
      return '<span class="'+(okp?"gok":"gno")+'">'+N.name+' '+txt+'</span>';
    }).join("")+'</div>';
    box.appendChild(tb);
  }
  if(!logKeys.length&&!keys.length){
    var d=document.createElement("div"); d.className="noempty";
    d.innerHTML="Nothing yet. Nothing is recorded until you touch it.<br>Start with the things that would be touched in a room like this: the door, the desk, the clock, the cabinet, the bin."+
      '<br><span style="color:#7d918f">还没有记录。你得先去碰东西——门、桌子、钟、柜子、垃圾桶，先看这些。</span>';
    box.appendChild(d); return;
  }
  Object.keys(ROOMS).forEach(function(r){
    var es=logKeys.filter(function(k){return S.log[k].room===r});
    if(!es.length)return;
    var hs=ROOMS[r].hs||[];
    var section=document.createElement("details");
    var h=document.createElement("summary");
    h.textContent=ROOMS[r].tag.split("·")[1].trim()+" · 现场记录 "+es.length+"/"+hs.length;
    section.appendChild(h);
    es.forEach(function(k){
      var e=S.log[k];
      var w=document.createElement("div"); w.className="objrec";
      w.innerHTML='<b>'+e.name+'</b>'+(e.clue?'<span class="tagc">CLUE</span>':'')+
        '<p>'+e.en+'</p><p class="zh">'+e.zh+'</p>';
      section.appendChild(w);
    });
    box.appendChild(section);
  });
}

/* ============ site map ============ */
function mapOrder(){
  var rooms=Object.keys(ROOMS);
  var order=[], q=[(CASE&&CASE.start)||rooms[0]];
  while(q.length){
    var r=q.shift();
    if(order.indexOf(r)>=0)continue;
    order.push(r);
    (ROOMS[r].hs||[]).forEach(function(h){
      if(h.enter&&ROOMS[h.enter]&&order.indexOf(h.enter)<0)q.push(h.enter);
    });
  }
  rooms.forEach(function(r){ if(order.indexOf(r)<0)order.push(r); });
  return order;
}
function renderMap(){
  var meta=(CASE&&CASE.meta)||{};
  $("#mapMeta").innerHTML=
    '<b>'+(meta.place||"")+'</b>'+(meta.time?' · '+meta.time:'')+
    (meta.note?'<br>'+meta.note:'')+
    (meta.zh?'<br><span style="color:#5d6f6d">'+meta.zh+'</span>':'');
  var order=mapOrder(), n=order.length;
  var BW=150,BH=84,GAP=54,PAD=14,H=BH+PAD*2, W=PAD*2+n*BW+(n-1)*GAP;
  var pos={}; order.forEach(function(r,i){pos[r]={x:PAD+i*(BW+GAP),y:PAD};});
  var svg='<svg viewBox="0 0 '+W+' '+H+'" width="'+W+'" height="'+H+'" style="display:block">';
  var done=[], idx={}; order.forEach(function(r,i){idx[r]=i;});
  order.forEach(function(r){
    (ROOMS[r].hs||[]).forEach(function(h){
      if(!h.enter||!pos[h.enter])return;
      if(Math.abs(idx[r]-idx[h.enter])!==1)return;   // 只画相邻房间的连接，避免连线穿过中间方块
      var key=[r,h.enter].sort().join("|");
      if(done.indexOf(key)>=0)return; done.push(key);
      var a=pos[r].x, b=pos[h.enter].x;
      if(Math.abs(a-b)<1)return;
      var left=Math.min(a,b)+BW, right=Math.max(a,b), y=PAD+BH/2;
      var dir=(b>a)?1:-1;
      var xt=(dir>0?right-3:right+3);
      svg+='<line x1="'+left+'" y1="'+y+'" x2="'+(xt-dir*7)+'" y2="'+y+'" stroke="#2f4a4c" stroke-width="1.4"/>';
      svg+='<polygon points="'+(xt-dir*8)+','+(y-4)+' '+(xt-dir*8)+','+(y+4)+' '+xt+','+y+'" fill="#2f4a4c"/>';
    });
  });
  order.forEach(function(r){
    var p=pos[r], R=ROOMS[r];
    var here=S.room===r, seen=S.roomsSeen&&S.roomsSeen[r];
    var looked=Object.keys(S.log||{}).filter(function(k){return S.log[k].room===r}).length;
    var all=(R.hs||[]).length;
    var label=(R.tag||"").split("·").pop().trim();
    var stroke=here?"#3fd2c0":(seen?"#3d5b52":"#1a2b29");
    var fill=here?"#0c2420":(seen?"#0a1614":"#080f10");
    svg+='<rect x="'+p.x+'" y="'+p.y+'" width="'+BW+'" height="'+BH+'" rx="6" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+(here?2:1)+'"/>';
    svg+='<text x="'+(p.x+11)+'" y="'+(p.y+23)+'" fill="'+(here?"#dff1ec":(seen?"#a9c0bb":"#5d6f6d"))+'" font-family="ui-monospace,Menlo,monospace" font-size="10.5" letter-spacing="1.4">'+label+'</text>';
    svg+='<text x="'+(p.x+11)+'" y="'+(p.y+42)+'" fill="#6f8482" font-family="ui-monospace,Menlo,monospace" font-size="8.5">'+looked+' / '+all+' looked</text>';
    svg+='<text x="'+(p.x+11)+'" y="'+(p.y+60)+'" fill="'+(here?"#3fd2c0":(seen?"#8fbf7a":"#46585a"))+'" font-family="ui-monospace,Menlo,monospace" font-size="8" letter-spacing="1.2">'+(here?"▸ YOU ARE HERE":(seen?"ENTERED":"NOT ENTERED"))+'</text>';
  });
  svg+='</svg>';
  $("#mapCanvas").innerHTML=svg;
  $("#mapNote").innerHTML="The plan is a reading aid — every door still has to be opened in the room.<br>图只是给你看方位和进度，门还得自己在房间里开。";
}
function openMap(){ renderMap(); $("#map").classList.remove("hidden"); }

/* ============ items ============ */
function addItem(t){
  var ph=document.querySelector(".inv-empty"); if(ph)ph.remove();
  if(document.querySelector('.item[data-id="'+t.id+'"]'))return;
  var b=document.createElement("button");
  b.className="item"; b.textContent=t.label; b.dataset.id=t.id;
  b.addEventListener("click",function(e){e.stopPropagation();openCard(t.id)});
  $("#invList").appendChild(b);
  if(S.items.indexOf(t.id)<0)S.items.push(t.id);
}

function removeItem(id){
  S.items=S.items.filter(function(x){return x!==id});
  var el=document.querySelector('.item[data-id="'+id+'"]');
  if(el)el.remove();
  if(!document.querySelector("#invList .item")){
    var ph=document.createElement("span"); ph.className="inv-empty";
    ph.textContent="还没有道具"; $("#invList").appendChild(ph);
  }
}

var cardZhOpen=false;
function openCard(id){
  var d=ITEMS[id]; if(!d)return;
  $("#card").dataset.id=id;
  $("#cardGlyph").textContent=d.glyph;
  $("#cardName").textContent=d.name;
  $("#cardSub").textContent=d.sub;
  var im=$("#cardImg");
  if(d.img){ im.src=d.img; im.classList.remove("hidden"); } else im.classList.add("hidden");
  paint($("#cardText"),d.en);
  $("#cardZh").textContent=d.zh;
  cardZhOpen=false; $("#cardZh").classList.add("hidden"); $("#cardZhBtn").classList.remove("on");
  $("#cardUse").textContent=(S.armed===id)?"取消使用":"使用道具";
  $("#card").classList.remove("hidden");
}
$("#cardZhBtn").addEventListener("click",function(e){e.stopPropagation();
  cardZhOpen=!cardZhOpen; this.classList.toggle("on",cardZhOpen);
  $("#cardZh").classList.toggle("hidden",!cardZhOpen)});
$("#cardClose").addEventListener("click",function(e){e.stopPropagation();$("#card").classList.add("hidden")});
$("#card").addEventListener("click",function(e){if(e.target.id==="card")$("#card").classList.add("hidden")});
$("#cardUse").addEventListener("click",function(e){
  e.stopPropagation();
  var id=$("#card").dataset.id;
  $("#card").classList.add("hidden");
  if(S.armed===id)disarm(); else arm(id);
});

function arm(id){
  S.armed=id; scene.classList.add("armed");
  updateRoomCount();
  window.scrollTo(0,0);
  document.querySelectorAll(".item").forEach(function(x){x.classList.toggle("on",x.dataset.id===id)});
  note("USING "+ITEMS[id].glyph+" "+ITEMS[id].name+" · tap an object in the room");
}
function disarm(silent){
  S.armed=null; scene.classList.remove("armed");
  updateRoomCount();
  document.querySelectorAll(".item").forEach(function(x){x.classList.remove("on")});
  if(!silent)note("已取消使用道具。");
}
$("#cancelUse").onclick=function(){disarm()};
scene.addEventListener("click",function(){ if(S.armed)disarm(); });
/* ============ use an item on an object ============ */
function ok(n){disarm(true);note(n||'');return true;}
function useOn(id,o){
  var t=S.room+"."+o.id;
  if(id==="bottle"&&t==="shed.cabinet"&&!S.flags.cab5){
    note("先打开药柜，才能把瓶子和柜里的空位比对。");
    return false;
  }
  logObj(o);
  updateRoomCount();
  clearEvidenceFlash();
  var TU=TALK_U[id+"|"+t];
  if(TU){
    showText(TU.t||o.name,TU.en,TU.zh);
    if(TU.clue)addClue(TU.clue);
    if(TU.sfx)sfx(TU.sfx);
    return ok(TU.note||"");
  }

  if(CASE&&CASE.uses){
    var U=CASE.uses[t+"|"+id];
    if(U){
      showText(U.t||o.name,U.en,U.zh);
      if(U.img)setObjImg(U.img);
      if(U.clues)U.clues.forEach(function(c){addClue(c)});
      if(U.sfx)sfx(U.sfx);
      return ok(U.note||"");
    }
  }

  if(id==="phones"&&t==="studio.console"){
    voice("wei-monitor",0.95);
    showText("MONITOR CHANNEL",
      "“Pull three down. If anyone asks, the tape jammed.”\n\nA low voice, very close to the mic. Then the fader clicks and the line goes quiet.",
      "“把三路拉下去。有人问就说磁带卡了。”\n\n一个很低的声音，离话筒极近。然后推子一响，线路安静了。");
    addClue("voice"); return ok();
  }
  if(id==="phones"&&t==="rack.deck"){
    playHiss(3);
    showText("THE DECK · MONITOR",
      "Room tone, faint as breath, and then nothing. Whatever was on this machine, someone has already played it out.",
      "室内底噪细得像呼吸，然后是空白。这台机器上的东西，早被人放完了。");
    return ok();
  }
  if(id==="cass"&&t==="rack.deck"){
    playTape();
    showText("THE TAPE · 00:47",
      "“...the corridor clock is fast, so when I say midnight I mean—”\n\nA fader slides down. The on-air return cuts out. The room mic still picks up a voice further away: “Is it rolling?”\n\nThirty seconds of nothing. Then a keypad: four digits, too fast to count.",
      "“……走廊的钟快了，所以我说零点的时候其实——”\n\n推子被拉下，录音里的直播返送断掉。室内话筒仍收进一个更远的声音：“录上了吗？”\n\n三十秒的空白。然后是四声按键，快得数不清。");
    addClue("tape"); return ok();
  }
  if(id==="cass"&&t==="studio.console"){
    showText("THE DESK · NO DECK",
      "This desk takes a jack, not a cassette. The machine that plays it is in the rack room, through that door.",
      "这张台子只吃插头，不吃磁带。能放它的机器在设备间，就在那扇门后面。");
    return ok();
  }
  if(id==="fuse"&&t==="rack.breaker"){
    showText("THE BREAKER PANEL",
      "The fuse seats with a click. Behind the wall a relay closes, the room gets brighter, and the deck's counter lights up: 00:47.",
      "保险丝“咔”地就位。墙后继电器闭合，房间亮了一度，磁带机计数器亮起来：00:47。");
    S.flags.power=1;
    sfx("relay");
    addClue("power"); removeItem("fuse");
    var h=document.getElementById("hs-hatch"); if(h)h.classList.add("seen");
    return ok();
  }
  if(id==="page"&&t==="studio.notice"){
    showText("THE PAGE × THE ROTA",
      "You hold the page up beside the rota. The circled name is S. LI. The log says S. LI, handover, 00:46. Same hand, both places — and the circle was drawn today, after the page was written.",
      "你把那页纸举到排班表旁边。被圈的名字是 S. LI；日志上写着 S. LI，00:46 交班。同一个人，两处都对上——而那个圈是今天画的。");
    addClue("li"); return ok();
  }
  if(id==="page"&&t==="studio.clock"){
    showText("THE PAGE × THE CLOCK",
      "00:47 in ink: channel three out. 00:47 on the wall: the minute the clock stopped. A clock does not choose the minute it dies.",
      "纸上 00:47：三路断了。墙上 00:47：钟停的那一分钟。钟不会自己挑时间死。");
    return ok();
  }
  if(id==="page"&&t==="archive.book"){
    showText("THE PAGE × THE BOOK",
      "The same book. In it, 00:51 is blank too — the page in your hand is the missing five minutes, torn out and carried two rooms away.",
      "同一本本子。里面的 00:51 也空着——你手里这页就是被撕掉的那五分钟，隔着两个房间。");
    return ok();
  }
  if(id==="photo"&&t==="archive.board"){
    showText("THE FACE ON THE BOARD",
      "The photograph is the woman on the rota, shot at this mic, in this room. It is the only face in the building that matches the name.",
      "照片上就是排班表那个人，在这间房、这支话筒前拍的。整栋楼只有这张脸配得上那个名字。");
    return ok();
  }
  if(id==="photo"&&t==="studio.notice"){
    showText("THE PHOTO × THE ROTA",
      "Same jaw, same look at the camera. Whoever circled the name knew the face without checking the file.",
      "同样的下颌，同样的看镜头方式。圈名字的人不用翻档案就认得这张脸。");
    return ok();
  }
  if(id==="tape2"&&t==="switcher.deck"){
    addClue("deckroute");
    voice("s2-caller",1);
    showText("THE DECK · SIDE B",
      "The deck takes the cassette and the counter starts to roll. A woman, close to a phone: “There's someone under the bed. I can hear them breathing. Are you on air? Are you recording this?”\n\nBehind her, faint and unmistakable, the station's own jingle — the one they only play inside this building.",
      "卡座吃进带子，计数轮转起来。一个女人贴着电话：“我床底下有人。我能听见他在呼吸。你在直播吗？你在录吗？”\n\n她身后有台呼，很轻，但不会听错——那支只有台里内部才放的台呼。");
    addClue("voice"); addClue("tape2"); sfx("good"); return ok();
  }
  toast("That doesn't fit there.");
  note("USING "+ITEMS[id].glyph+" "+ITEMS[id].name+" · try another spot");
  return false;
}

/* ============ pad ============ */
var PADCFG=null;
function openPad(cfg){
  PADCFG=cfg; S.pad=""; S.padTried=true;
  $("#pad h3").textContent=cfg.title;
  $("#pad .padbox p").textContent=cfg.sub+" · 数字键输入，退格修改，回车确认";
  $("#padfoot").textContent=""; $("#padfoot").className="padfoot";
  $("#pad").classList.remove("hidden");
  drawDots();
  $("#keys .ok").focus();
}
function drawDots(){
  var row=$("#dotrow"); row.innerHTML="";
  for(var i=0;i<PADCFG.len;i++){
    var d=document.createElement("div"); d.className="dot";
    d.textContent=S.pad[i]||""; row.appendChild(d);
  }
}
(function buildKeys(){
  var k=$("#keys");
  ["1","2","3","4","5","6","7","8","9"].forEach(function(n){
    var b=document.createElement("button"); b.textContent=n;
    b.onclick=function(){if(S.pad.length<PADCFG.len){S.pad+=n;drawDots();sfx("key")}};
    k.appendChild(b);
  });
  var c=document.createElement("button"); c.textContent="CL"; c.className="cl";
  c.onclick=function(){S.pad="";drawDots();$("#padfoot").textContent="";$("#padfoot").className="padfoot"};
  k.appendChild(c);
  var z=document.createElement("button"); z.textContent="0";
  z.onclick=function(){if(S.pad.length<PADCFG.len){S.pad+="0";drawDots();sfx("key")}};
  k.appendChild(z);
  var ok=document.createElement("button"); ok.textContent="OK"; ok.className="ok";
  ok.onclick=submit;
  k.appendChild(ok);
})();
document.addEventListener("keydown",function(e){
  if($("#pad").classList.contains("hidden") || e.ctrlKey || e.altKey || e.metaKey) return;
  if(/^\d$/.test(e.key)){
    e.preventDefault();
    if(!e.repeat && S.pad.length<PADCFG.len){S.pad+=e.key;drawDots();sfx("key");$("#keys .ok").focus();}
  }else if(e.key==="Backspace"){
    e.preventDefault(); S.pad=S.pad.slice(0,-1);drawDots();
  }else if(e.key==="Escape"){
    e.preventDefault(); $("#pad").classList.add("hidden");$("#padBtn").focus();
  }else if(e.key==="Enter" && (!e.target.closest("#keys button") || e.target.matches(".ok"))){
    e.preventDefault(); if(!e.repeat) submit();
  }
});
function submit(){
  if(!PADCFG)return;
  var f=$("#padfoot");
  if(S.pad.length<PADCFG.len){f.className="padfoot";f.textContent=PADCFG.len+" DIGITS";return;}
  if(S.pad===PADCFG.code){
    $("#pad").classList.add("hidden");
    sfx("good");
    setTimeout(function(){sfx("open")},380);
    if(PADCFG.onOk==="brief")openBrief();
    else if(PADCFG.onOk==="go")goRoom(PADCFG.to);
    else PADCFG.onOk();
  }else{
    S.bad++;
    sfx("bad");
    f.className="padfoot bad"; f.textContent=PADCFG.fail;
    $("#padbox").classList.add("shake");
    setTimeout(function(){$("#padbox").classList.remove("shake")},320);
    S.pad=""; drawDots();
  }
}
$("#pad").addEventListener("click",function(e){if(e.target.id==="pad")$("#pad").classList.add("hidden")});
$("#padBtn").addEventListener("click",function(e){
  e.stopPropagation();
  if(!S.sel||!S.sel.key)return;
  openPad(S.sel.key);
});

/* ============ briefcase ============ */
function openBrief(){
  if(S.flags.brief){
    showText("THE BRIEFCASE",
      "Already open, and empty except for the smell of hotel carpet.",
      "已经开了，空了，只剩地毯的味道。");
    return;
  }
  S.flags.brief=1;
  showText("THE BRIEFCASE",
    "The catch lets go. Inside: a cassette with 00:47 inked on the spine, wound almost to the end, and a folded hotel card — room 214, checked in at 23:58, one night only. People check in like that when they are not planning to come back.",
    "锁扣弹开。里面是一盘脊上写着 00:47 的磁带，几乎卷到底；还有一张折起来的旅馆房卡——214 房，23:58 入住，只住一晚。不是打算回来的人，才会这样开房。");
  addItem({id:"cass",label:"▤ CASSETTE 00:47"});
  note("OPENED · CASSETTE FOUND");
}

/* ============ board + accusation ============ */

var CASE_REASONING={
  1:{
    room:"archive",clues:{
      clock:"停住的墙钟",page:"撕下的值班日志",fader:"三路推子",tape:"失落的录音",
      file:"人事档案",cardlog:"走廊门禁记录",roster:"打卡钟记录",
      li:"排班表上的红圈",voice:"监听里的指令",shelf:"空的磁带格",weicard:"魏的刷卡时间",story:"被撤下的水厂稿"
    },
    required:{
      method:"你交代了时间和门禁，但还没解释为什么直播断了、室内录音还在。",
      access:"你解释了断讯的时间和手法，但这两条都没有把嫌疑人和现场连起来。"
    },
    people:{shen:"当晚主持人。值班日志上写着她 00:46 交班。",wei:"夜班工程师。声轨里还有一道来自监听侧的声音。",zhou:"周末主持人。排班表上他的离岗时间是 22:10。"},
    objections:{wei:"魏的声音只能证明他在监听。你出示的门禁记录，刷卡人和他对不上。",zhou:"周的排班记录对不上这个时间，而且门禁证据指向别人的工牌。"},
    rules:[
      {id:"time",label:"断讯时刻",prompt:"墙上的钟和电台的记录，能对上同一分钟吗？",
       pairs:[["clock","page"]],need:"回播音间看看能显示时间的物件和值班记录。",
       retry:"找一条现场时间，再找一条独立写下断讯时间的记录。",
       result:"墙钟停在 00:47，值班日志也记下三路在 00:47 断讯。这个时间可以拿来核对门禁记录。"},
      {id:"method",label:"断讯手法",prompt:"为什么直播里少了三十秒，录音却留了下来？",
       pairs:[["tape","fader"]],need:"看看播音台上的控制器。录音带需要在设备间的卡座播放。",
       retry:"指令和空带格只说明有人说过什么、带子放过哪里。要对照断讯时的录音和能切断直播的装置。",
       result:"录音里听到推子滑下后，话音仍留在室内话筒。播音台的三路推子只切直播，所以录音没有一起中断。"},
      {id:"access",label:"门禁归属",prompt:"断讯后两秒，谁的工牌从外面锁上了播音间？",
       pairs:[["cardlog","file"],["cardlog","roster"]],
       need:"从设备间的服务门去走廊查门禁。再找一份能把卡号和人名对起来的记录。",
       retry:"要先确定锁门时读到的卡号，再用另一份独立记录查卡号对应的人。",
       result:"00:47:02 的门禁记录是 1194。持卡人是沈黎。她的卡在断讯后两秒出现在播音间门外。"}
    ]
  },
  2:{
    room:"switcher",
    clues:{line4:"亮起的四号线",log:"热线通话记录",karen:"划去名字的排班表",splice:"机架上的新接线",
      deadpair:"屋顶剪断的外线",voice:"卡座里的人声",tape2:"垃圾桶里的旧带",deckroute:"备用卡座的输出线",
      broadcast:"控制台值班签条",tools:"刻着马师傅名字的工具",ma2:"访客簿上的最后签名"},
    required:{
      playback:"楼外接不进来，只能说明信号来自楼内。要证明那通「电话」是录音，还缺声音和卡座之间的联系。",
      operator:"你解释了信号怎么进直播，但还缺证据说明是谁把四号线送上了节目。"
    },
    people:{alan:"当晚主持热线节目。",karen:"曾任导播，已离开电台六年。",ma:"退休的总机房工程师。"},
    objections:{karen:"你出示的是卡座播放的声音。录音里的人和当晚把录音送上节目的主持人是两回事。",ma:"马师傅的名字在工具上。能对上那次开播时间和线路的，是另一份值班签条。"},
    rules:[
      {id:"source",label:"信号来源",prompt:"机架上的四号线重新接上了。楼外的电话真能打进来吗？",
       pairs:[["splice","deadpair"]],need:"先看总机房机架，再沿电缆楼梯上屋顶看外线。",
       retry:"一头要看机架里接上了什么，另一头要查楼外的线路有没有恢复。",
       result:"四号线只在机房这一端接活了。屋顶外线仍被剪断，所以节目里的信号只能从楼内送入。"},
      {id:"playback",label:"来电还是录音",prompt:"是谁在电话那头，还是根本就没有实时来电？",
       pairs:[["voice","deckroute"]],need:"把从直播间捡到的磁带放进备用卡座。也查一查卡座接向哪里。",
       retry:"光听见人声还不能确定来路。需要找到这段声音和四号线之间的实物连接。",
       result:"磁带里有刚才那段求救和本台台呼。卡座的输出直接接进四号线，录音可以伪装成打进热线的电话。"},
      {id:"operator",label:"谁送上节目",prompt:"哪两条记录能把这次上播和当时操作控制台的人对起来？",
       pairs:[["log","broadcast"]],need:"回直播间核对通话日志和控制台上的值班签条。",
       retry:"排班表只说明谁当晚值班。要找写着节目实际播出时间和线路的两条记录。",
       result:"热线日志记下 00:47、四号线。控制台的签条在同一时刻记录 Alan Wu 打开了四号线的直播通道。"}
    ]
  },
  3:{
    room:"shop",
    clues:{booking:"预约簿上的预约",frame:"放大的最后一格",time:"损坏的暗房计时器",watcher:"肖像墙上的比对结果",
      kessler:"底片柜的客户卡",ledger:"租金账簿",neg:"禁止冲洗的信封",hasp:"巷子里的外搭扣",
      fire:"消防员留的现场记录",wheeltracks:"向外的车轮印",mira:"米拉的入院记录"},
    required:{
      trap:"你把照片里的人和日期对上了，但还要解释门为什么打不开、火从哪里起。",
      identity:"你重建了火灾现场，却还没证明照片里的长衣男子是谁。"
    },
    people:{kessler:"照相馆的房东，至今仍收这栋楼的房租。",mira:"摄影师的女儿，火灾那年十九岁。",tommy:"当年十六岁，在店里帮忙冲印。"},
    objections:{mira:"你出示的肖像比对和客户卡指向一位男房东。入院记录还能核对米拉那晚在哪里。",tommy:"那张旧肖像能通过客户卡查到姓名。它拍的不是当年的学徒。"},
    rules:[
      {id:"photoTime",label:"照片时刻",prompt:"最后一格是摄影师事先安排的，还是事后碰巧留下的？",
       pairs:[["booking","frame"]],need:"去店堂翻预约簿，再用暗房放大机查看底片边缘的时间。",
       retry:"坏掉的计时器能旁证时间。要回答是否提前安排，还要找到拍摄前写下的记录。",
       result:"预约簿显示 Dan 提前三周约了 04:10。底片边缘也是 04:10，拍下的正是领口打着补丁的男子拿钱箱走出暗房的一刻。"},
      {id:"trap",label:"封门与起火",prompt:"起火时，为什么暗房里的人没能从后门离开？",
       pairs:[["hasp","fire"]],need:"检查后巷门外的搭扣，以及暗房放相纸的壁柜旁留下的记录。",
       retry:"有火灾就一定有人被锁在里面吗？需要用门上的实物和起火当时的现场记录相互印证。",
       result:"消防记录写着相纸柜先起火，消防员必须从巷子里撬门。外搭扣的安装位置解释了里面的人为何开不了门。"},
      {id:"identity",label:"长衣男子",prompt:"两张照片里的那身长大衣，能和一份实名记录对上吗？",
       pairs:[["watcher","kessler"]],need:"拿定影盘里的照片去对照肖像墙，再在底片柜里查旧肖像的客户卡。",
       retry:"同一件外套只说明照片可能拍到了同一个人。再找能用肖像编号核对姓名的资料。",
       result:"湿相片里男子领口的补丁，也出现在编号 58-12 的墙上肖像里。客户卡把这个编号对应到房东 Ed Kessler。"}
    ]
  },
  4:{
    room:"service",
    clues:{ticket:"停用车站的剪票孔",file:"手提箱里的听证案卷",stop:"与停车时刻对上的信号日志",tacho:"行车记录纸",
      wedge:"踏板下的木楔",seal:"对不上的邮包车铅封",wire:"钉在票钎上的电报",marek:"签过字的制动日志",
      seats:"铺位板",lenasack:"更改过的邮袋清单"},
    required:{
      transfer:"这次停车是真实的，但单靠时间还看不出驾驶室和邮包车被动过哪些手脚。",
      order:"木楔和铅封能解释操作过程。还要找证据说明谁接到指令，又有邮包车钥匙。"
    },
    people:{marek:"列车长，在这条线上工作十六年。",hess:"七号铺的医生，正赶去开会。",lena:"十一号铺的记者，原定去听证会采访。"},
    objections:{hess:"医生的行程和邮包车钥匙没有联系。电报和制动日志指向的是别人。",lena:"记者准备去听证会，并无证据表明她开过邮包车。你出示的电报也不是寄给她的。"},
    rules:[
      {id:"stopTime",label:"停车窗口",prompt:"02:14 是案卷里旧事故的时间，还是夜车这一次真的停了？",
       pairs:[["stop","tacho"]],need:"在服务车厢书桌上摊开听证案卷，再去驾驶室找机器留下的记录。",
       retry:"案卷能解释信号借口。要证明当晚车真的停了，还得用行车记录上的当次读数。",
       result:"案卷中的信号日志给了 02:14 这个时间；行车记录确认夜车当晚也在 02:14 制动，02:18 才松开，实际停了四分钟。"},
      {id:"transfer",label:"离岗与调包",prompt:"有人如何离开驾驶室，又能看出哪节车厢被重新打开过？",
       pairs:[["wedge","seal"]],need:"查驾驶室的安全踏板，再将服务车厢后门铅封和清单对照。",
       retry:"要同时证明驾驶室可以暂时无人，以及有人打开后又封上了另一节车厢。",
       result:"木楔压住了报警踏板，驾驶室可以暂时无人；邮包车的 4471 与清单上的 4472 不符，说明它被打开并换了铅封。"},
      {id:"order",label:"指令与权限",prompt:"谁收到了拦截证人的命令，也有打开邮包车的权限？",
       pairs:[["wire","marek"]],need:"去服务车厢看钉住的电报和签过名的制动日志。",
       retry:"一份材料要写明命令发给谁，另一份要说明那个人能实际打开邮包车。",
       result:"电报名指 Marek 阻止证人到达听证会。制动日志也签着他的名字，邮包车的钥匙由他单独持有。"}
    ]
  },
  5:{
    room:"shed",
    clues:{graft:"兰花根部的接线",tag:"甘蓝的编号牌",dose:"药柜的领取登记",heart:"死亡证明",bottle:"与柜架吻合的药瓶",
      penhale:"最后一行签名和契约",cup:"夜杯与送杯记录",ash:"灰斗里的种子袋",aylmer:"园艺师的温度记录",
      stoke:"炉门钩上的湿手套"},
    required:{
      medicine:"拼接的花说明有人作假，但没解释死者实际接触了什么。要把药瓶和夜杯放进证据链。",
      delivery:"光证明药出了柜、进了杯还不够。还需要把领药和送杯的人对上。"
    },
    people:{penhale:"死者的遗孀，参与温室的捐赠事务。",aylmer:"温室馆长，负责那株新兰花。",ilya:"园丁，发现过兰花的接合处。"},
    objections:{aylmer:"花的作假可以追到园艺师。领药签名和交接夜杯的人名却对不上她。",ilya:"发现嫁接不是经手夜杯的证据。你出示的领取和送杯记录都指向别的人。"},
    rules:[
      {id:"flower",label:"兰花真假",prompt:"所谓新兰花，有没有能拆穿它的现场痕迹？",
       pairs:[["graft","tag"]],need:"分别看兰花根部和插在那只花盆里的牌子。",
       retry:"要同时看植株本身有没有动过手脚，以及这只盆原来登记的是什么植物。",
       result:"根部是两株绑在一起，苔藓染过色，盆里却挂着甘蓝的编号牌。温室展示的「新品种」是拼出来的。"},
      {id:"medicine",label:"从药瓶到夜杯",prompt:"有什么能把药柜缺掉的药和死者当晚用的杯子串起来？",
       pairs:[["bottle","cup"]],need:"把棕药瓶带回工具棚的药柜核对，再回温室查看长凳上的夜杯和记录。",
       retry:"死亡证明只写了心力衰竭。要找能追溯来源的那只药瓶和当晚的杯子。",
       result:"棕瓶和药柜空位吻合，瓶身批号也与夜杯底扣着的配药纸一致。药柜里缺掉的药和死者当晚喝的东西连上了。"},
      {id:"delivery",label:"谁领药送杯",prompt:"谁既在药品的领取记录上签了字，也亲自经手了当晚的夜杯？",
       pairs:[["penhale","cup"]],need:"检查药瓶归位后找到的签名，再看温室长凳上夜杯旁的交接记录。",
       retry:"一份署名只能说明领过药，要用另一份记录确认同一个人送了夜杯。",
       result:"领取登记末行是 M. Penhale，夜杯的交接单也注明由她亲手送去。两条记录把她和药瓶、死者的杯子连了起来。"}
    ]
  },
  6:{
    room:"nave",
    clues:{bell:"钟唇上的血迹和羊毛",clock:"被卡在 12:04 的齿轮",rope:"剪断后用蜡贴回的绳",hale:"铁箱内的铅皮卖据",
      keyreg:"钟楼钥匙借还簿",typeset:"提前排好的堂刊",stops:"风琴音栓的指印",
      hymn:"折过角的葬礼圣歌",lucy:"手套与证人的陈述",ambrose:"教会会议记录"},
    required:{
      ropeTrap:"钟和堂刊的时刻值得怀疑，但还需要证明绳子曾被做过手脚，且钟楼里确实发生了撞击。",
      keyHolder:"你解释了现场的绳子和钟，却没说明谁能进去，以及为什么要掩盖发生的事。"
    },
    people:{hale:"管钟楼的司事，也管铁箱和钥匙。",ambrose:"教区牧师，负责修缮事务。",lucy:"风琴师的女儿，后来发现了遗体。"},
    objections:{ambrose:"参与修屋顶不能证明进过钟楼。借还簿上覆盖案发时段的签名不是他的。",lucy:"找到遗体和提前动过钟绳是两回事。你出示的钥匙记录和铅皮买卖都对不上她。"},
    rules:[
      {id:"clockStory",label:"可疑时间",prompt:"钟停在一个精确时刻，堂刊也写着午夜钟声。为什么不能照信？",
       pairs:[["clock","typeset"]],need:"查钟楼的钟芯，再到祭衣室查看还锁在版里的堂刊。",
       retry:"找一条时间被人为定住的证据，再找一条在事情发生前就写好的记录。",
       result:"齿轮被人为卡在 12:04，堂刊却早在 23:20 就排好了「午夜钟响两次」。这两个时间都可以被事先安排。"},
      {id:"ropeTrap",label:"绳与撞击",prompt:"哪两处痕迹能说明，这次坠落和一条被动过的钟绳有关？",
       pairs:[["rope","bell"]],need:"在钟楼同时近看钟绳的断面和钟口的残留物。",
       retry:"要把绳子的损坏方式和实际发生撞击的位置对上。",
       result:"绳子被剪断又用蜡贴回，表面像是完好的。钟口留下血和羊毛，证明坠落前人在钟边发生过撞击。"},
      {id:"keyHolder",label:"钥匙与动机",prompt:"案发时谁能进入钟楼，又有什么账目不愿被别人翻到？",
       pairs:[["keyreg","hale"]],need:"在祭衣室查钥匙借还簿；钟楼的铁箱里有一份卖据。",
       retry:"账目能说明动机，但还得用借还记录证明这人当时可以上钟楼。",
       result:"W. Hale 持着唯一的钟楼钥匙，覆盖了案发时段。铁箱卖据也有他的签名，记录他分批卖掉了钟楼的铅皮。"}
    ]
  }
};
var deductionIndex=0, pickedClues=[];
function deductionCount(){return Object.keys(S.deductions).length}
function deductionsComplete(){return deductionCount()===CASE.inference.rules.length}
function matchPair(rule,chosen){
  return Array.isArray(chosen)&&chosen.length===2&&rule.pairs.some(function(pair){
    return pair.every(function(k){return chosen.indexOf(k)>=0});
  });
}
function firstOpenDeduction(){
  return CASE.inference.rules.findIndex(function(d){return !S.deductions[d.id]});
}
function evidenceCard(id,title,body){
  var button=document.createElement("button");
  button.type="button";
  button.className="deduction-card";
  button.dataset.clue=id;
  button.setAttribute("aria-pressed","false");
  var label=document.createElement("b");
  label.textContent=title;
  var summary=document.createElement("span");
  summary.textContent=body;
  button.appendChild(label);
  button.appendChild(summary);
  return button;
}
function paintDeduction(index){
  deductionIndex=index;
  pickedClues=[];
  var rule=CASE.inference.rules[index], solved=S.deductions[rule.id];
  var next=firstOpenDeduction(), full=next===-1;
  var questions=$("#deductionQuestions"), list=$("#deductionCards");
  questions.textContent="";
  CASE.inference.rules.forEach(function(d,i){
    var b=document.createElement("button");
    b.type="button";
    b.textContent=(S.deductions[d.id]?"✓ ":"")+d.label;
    b.setAttribute("aria-pressed",i===index?"true":"false");
    b.onclick=function(){paintDeduction(i);questions.children[i].focus()};
    questions.appendChild(b);
  });
  $("#deductionPrompt").textContent=rule.prompt;
  $("#deductionHelp").textContent="选两条能回答这个问题的线索。";
  $("#deductionHelp").classList.toggle("hidden",!!solved);
  $("#deductionResult").textContent=solved?rule.result:"";
  $("#deductionResult").classList.toggle("hidden",!solved);
  var enough=rule.pairs.some(function(pair){return pair.every(function(k){return S.clues[k]})});
  var need=$("#deductionNeed");
  need.textContent="调查方向 · "+rule.need;
  need.classList.toggle("hidden",enough||!!solved);
  list.textContent="";
  var available=solved||Object.keys(CASE.inference.clues).filter(function(k){return S.clues[k]});
  available.forEach(function(k){
    var card=evidenceCard(k,CASE.inference.clues[k],CLUES[k][2]);
    if(solved)card.disabled=true;
    else card.onclick=function(){
      var pos=pickedClues.indexOf(k);
      if(pos>=0)pickedClues.splice(pos,1);
      else if(pickedClues.length<2)pickedClues.push(k);
      else{
        $("#deductionFeedback").textContent="已选两条。再点一次已选线索可以撤下。";
        return;
      }
      card.setAttribute("aria-pressed",pos<0?"true":"false");
      var names=pickedClues.map(function(id){return CASE.inference.clues[id]}).join(" × ");
      $("#deductionFeedback").textContent=names||"还没有放上线索。";
      $("#connectClues").disabled=pickedClues.length!==2;
    };
    list.appendChild(card);
  });
  $("#connectClues").classList.toggle("hidden",!!solved);
  $("#connectClues").disabled=true;
  $("#advanceDeduction").classList.toggle("hidden",!solved||full);
  $("#toAccusation").classList.toggle("hidden",!full||S.room!==CASE.inference.room);
  $("#deductionFeedback").textContent=full&&S.room!==CASE.inference.room?"三条结论已确认。去"+CASE_BRIEFS[CASE.id].board+"提交指认。":
    solved?"这条结论已记入案卷。":available.length?"还没有放上线索。":"先到现场收集线索。";
  $("#deductionScroll").scrollTop=0;
}
function openDeduction(){
  if(S.done)return;
  var index=firstOpenDeduction();
  paintDeduction(index<0?0:index);
  toastEl.classList.remove("on");
  $("#deduction").showModal();
}
$("#deductionBtn").onclick=openDeduction;
$("#deductionClose").onclick=function(){$("#deduction").close()};
$("#advanceDeduction").onclick=function(){
  paintDeduction(firstOpenDeduction());
  $("#deductionQuestions").children[deductionIndex].focus();
};
$("#toAccusation").onclick=function(){
  $("#deduction").close();
  openEvidenceAccusation();
};
$("#connectClues").onclick=function(){
  var rule=CASE.inference.rules[deductionIndex];
  if(!matchPair(rule,pickedClues)){
    $("#deductionFeedback").textContent=rule.retry;
    return;
  }
  S.deductions[rule.id]=pickedClues.slice();
  saveCase();
  renderGoal();
  if(S.sel&&S.sel.act==="board")boardCheck();
  sfx("good");
  paintDeduction(deductionIndex);
  var advance=$("#advanceDeduction"), accuse=$("#toAccusation");
  if(!advance.classList.contains("hidden"))advance.focus();
  else if(!accuse.classList.contains("hidden"))accuse.focus();
  else $("#deductionClose").focus();
};

function openEvidenceAccusation(){
  if(S.room!==CASE.inference.room||!deductionsComplete()||S.done)return;
  var suspect=null, evidence=[];
  var panel=$("#accuse"), people=$("#suspects"), proof=$("#accProof"), submit=$("#submitAccusation"), verdict=$("#verdict");
  $("#accQ").textContent=CASE_BRIEFS[CASE.id].question;
  $("#accSub").textContent="先选一个人，再出示两条结论。一条解释手法，一条把当时的现场和具体的人连起来。";
  $("#accClose").textContent="返回调查";
  people.textContent="";
  proof.textContent="";
  verdict.textContent="";
  function ready(){
    verdict.textContent="";
    submit.disabled=!(suspect&&evidence.length===2);
  }
  SUSPECTS.forEach(function(person){
    var b=evidenceCard(person.id,person.name,CASE.inference.people[person.id]);
    b.classList.add("sus");
    b.onclick=function(){
      suspect=person;
      Array.prototype.forEach.call(people.children,function(choice){
        choice.setAttribute("aria-pressed",choice===b?"true":"false");
      });
      ready();
    };
    people.appendChild(b);
  });
  var heading=document.createElement("h3");
  heading.textContent="出示证据 · 选两条";
  proof.appendChild(heading);
  CASE.inference.rules.forEach(function(rule){
    var title=S.deductions[rule.id].map(function(k){return CASE.inference.clues[k]}).join(" × ");
    var b=evidenceCard(rule.id,title,rule.result);
    b.onclick=function(){
      var pos=evidence.indexOf(rule.id);
      if(pos>=0)evidence.splice(pos,1);
      else if(evidence.length<2)evidence.push(rule.id);
      else{
        verdict.textContent="已选两条。再点一次已选证据可以撤下。";
        return;
      }
      b.setAttribute("aria-pressed",pos<0?"true":"false");
      ready();
    };
    proof.appendChild(b);
  });
  submit.onclick=function(){
    if(submit.disabled)return;
    var required=CASE.inference.required;
    var missing=Object.keys(required).find(function(k){return evidence.indexOf(k)<0});
    if(missing){
      verdict.textContent=required[missing];
      return;
    }
    if(!suspect.right){
      verdict.textContent=CASE.inference.objections[suspect.id];
      return;
    }
    closeAccusation();
    win();
  };
  ready();
  submit.classList.remove("hidden");
  proof.classList.remove("hidden");
  panel.classList.remove("hidden");
  panel.scrollTop=0;
  people.firstElementChild.focus();
}

function boardCheck(){
  $("#caseBtn").textContent=deductionsComplete()?"⚖ 带证据指认":"展开推理板";
  $("#caseBtn").classList.remove("hidden");
}

var SUSPECTS=[
 {id:"shen",name:"SHEN LI",desc:"Host, six years. Signed out at 00:46 — the last line has no signature.",right:true},
 {id:"wei",name:"WEI",desc:"Night engineer. Behind the glass, on the other side of the tape.",
  why:"Wei's voice is on the tape asking whether it was rolling. A man asking that is not the man with his hand on the fader."},
 {id:"zhou",name:"ZHOU",desc:"Weekend host. Off the roster at 22:10, in old ink.",
  why:"Zhou's last line is 22:10, in ink older than your page. He was not in the building at midnight."}
];
$("#caseBtn").addEventListener("click",function(e){
  e.stopPropagation();
  if(deductionsComplete())openEvidenceAccusation();
  else openDeduction();
});
function closeAccusation(){
  $("#accuse").classList.add("hidden");
  if(!$("#caseBtn").classList.contains("hidden"))$("#caseBtn").focus();
  else $("#deductionBtn").focus();
}
$("#accClose").addEventListener("click",closeAccusation);
$("#accuse").addEventListener("keydown",function(e){if(e.key==="Escape")closeAccusation()});

/* ============ end ============ */
var THREAD={
 1:"THE THREAD · the tape was six years old. The line it came out of was kept warm by somebody. One channel, still breathing, three streets north.",
 2:"THE THREAD · Alan never threw the negative away. Somebody printed that call, and the shop that printed it closed thirty years ago.",
 3:"THE THREAD · the print was taken on a platform at 04:10. There is a train that stops there with one carriage nobody boards.",
 4:"THE THREAD · the manifest lists a crate of orchids, signed for at a greenhouse two counties east. The signature is a married name.",
 5:"THE THREAD · the orchid was sent on to a church. That bell rings twice at midnight and nobody will say why.",
 6:"THE THREAD · six files closed, one hand on all six. The seventh was slid under the door while you were reading."
};
function win(){
  if(S.done)return;
  pauseClock();
  S.done=true;
  saveCase();
  renderGoal();
  showEnding();
}
function showEnding(){
  var words=Object.keys(S.vocab).length, hn=S.hintN||0, bad=S.bad||0;
  var secs=Math.floor(caseTime()/1000);
  var mm=String(Math.floor(secs/60)).padStart(2,"0"), ss=String(secs%60).padStart(2,"0");
  var score=100-hn*4-bad*3; score=Math.max(0,Math.min(100,score));
  var grade=score>=85?"S":score>=70?"A":score>=55?"B":"C";
  var E=ENDING||{};
  var next=CASES[CASE.id]||null;
  var html='<div class="box"><h2>'+(E.h2||"THE DOOR OPENS")+'</h2>'+
    '<div class="end-nav">'+(next?'<button type="button" id="nextCase">下一案 · '+CASE_BRIEFS[next.id].title+'</button>':'')+
    '<button class="restart" id="toCases">案件列表</button></div>'+
    '<p>'+(E.en||"")+'</p>'+
    '<p style="font-family:-apple-system,sans-serif;font-size:12.5px;color:#7d918f;line-height:1.7">'+(E.zh||"")+'</p>';
  if(E.evi){
    html+='<div class="evi"><div class="evi-t">'+E.evi.t+'</div>'+
      '<p>'+E.evi.en+'</p>'+
      '<p class="evi-zh">'+E.evi.zh+'</p>'+
      (E.evi.voice?'<button class="playbtn" id="playConfess">'+E.evi.btn+'</button>':'')+'</div>';
  }
  if(deductionsComplete()){
    html+='<div class="proof"><div class="proof-t">你的证据链</div>';
    CASE.inference.rules.forEach(function(d){
      var sources=S.deductions[d.id].map(function(k){return CASE.inference.clues[k]}).join(" × ");
      var submitted=Object.prototype.hasOwnProperty.call(CASE.inference.required,d.id);
      html+='<div class="pout"><b>'+(submitted?"已出示 · ":"")+sources+'</b><span>'+d.result+'</span></div>';
    });
    html+='</div>';
  }
  if(CASE&&CASE.proof){
    var pf=CASE.proof;
    html+='<div class="proof"><div class="proof-t">'+pf.title+'</div>'+
      '<div class="proof-sub">TIMELINE · 时间线</div>';
    pf.timeline.forEach(function(r){
      html+='<div class="prow"><span class="pwhen">'+r[0]+'</span><span class="pwho">'+r[1]+'</span>'+
        '<span class="pwhat">'+r[2]+'<em>'+r[3]+'</em></span></div>';
    });
    html+='<div class="proof-sub">MEANS · 手段</div><p class="pline">'+pf.means+'<em>'+pf.meansZ+'</em></p>'+
      '<div class="proof-sub">OPPORTUNITY · 时机</div><p class="pline">'+pf.opp+'<em>'+pf.oppZ+'</em></p>'+
      '<div class="proof-sub">ONE BY ONE · 逐个排除</div>';
    pf.out.forEach(function(o){
      html+='<div class="pout"><b>'+o[0]+'</b><span>'+o[1]+'</span></div>';
    });
    html+='</div>';
  }
  var TST=[];
  Object.keys(NPCS).forEach(function(k){
    var N=NPCS[k], st=S.talk&&S.talk[k];
    if(!N||N.c!==((CASE&&CASE.id)||0)||!st||!st.pressed)return;
    TST.push([N.name,N.role,N.press.a,st.p2&&N.press2?N.press2.a2:null]);
  });
  if(TST.length){
    html+='<div class="proof"><div class="proof-t">TESTIMONY · 证词</div>';
    TST.forEach(function(x){
      html+='<div class="pout"><b>'+x[0]+'</b><span><em style="font-style:normal;font-size:9px;letter-spacing:.1em;color:#6f8f8a;display:block;margin-bottom:3px">'+x[1]+'</em>'+
        x[2].replace(/\n\n/g," ")+(x[3]?'<br><em style="color:#8fbf7a;font-family:-apple-system,sans-serif;font-size:12px">'+x[3].replace(/\n\n/g," ")+'</em>':'')+'</span></div>';
    });
    html+='</div>';
  }
  if(E.add&&E.add.req&&E.add.req.every(function(c){return S.clues[c]})){
    html+='<div class="evi add"><div class="evi-t">'+E.add.t+'</div>'+
      '<p>'+E.add.en+'</p>'+
      '<p class="evi-zh">'+E.add.zh+'</p></div>';
  }else if(E.add){
    html+='<p style="font-family:monospace;font-size:9.5px;letter-spacing:.14em;color:#5d6f6d;line-height:1.9">NOT IN THE FILE · you closed it right, but something in these rooms was never opened.</p>';
  }
  var wl=Object.keys(S.vocab||{});
  if(wl.length){
    html+='<div class="evi" style="border-color:#1d2f2b"><div class="evi-t" style="color:#3fd2c0">NEW WORDS · '+wl.length+'</div>';
    wl.slice(0,14).forEach(function(w){
      var h=dictFind(w),dd=h?h.d:null,ipa=(dd&&dd[0])?'/'+dd[0]+'/':'';
      html+='<div style="display:flex;gap:10px;align-items:baseline;padding:5px 0;border-bottom:1px solid #16241f">'+
        '<span style="font-family:ui-monospace,Menlo,monospace;font-size:12px;color:#d8e6e2;min-width:110px">'+w+'</span>'+
        '<span style="font-family:ui-monospace,Menlo,monospace;font-size:10.5px;color:#6f8f8a;min-width:110px">'+ipa+'</span>'+
        '<span style="font-family:-apple-system,sans-serif;font-size:11.5px;color:#a9c0bb;flex:1">'+(dd?dd[1]:'常用词')+'</span>'+
        '<button data-say="'+w+'" style="background:none;border:0;color:#3fd2c0;font-size:12px;cursor:pointer">🔊</button></div>';
    });
    if(wl.length>14)html+='<p style="font-family:-apple-system,sans-serif;font-size:11px;color:#6f8f8a;margin:8px 0 0">+'+(wl.length-14)+' more in the word book.</p>';
    html+='</div>';
  }
  var th=THREAD[(CASE&&CASE.id)||1];
  if(th)html+='<p style="font-family:ui-monospace,Menlo,monospace;font-size:9.5px;letter-spacing:.13em;color:#7d918f;line-height:2;margin-top:14px">'+th+'</p>';
  html+='<div class="grade"><span class="g">'+grade+'</span>'+
    '<span class="gs">WORDS '+words+'<br>TIME '+mm+':'+ss+'<br>HINTS '+hn+' · WRONG CODES '+bad+'</span></div>'+
    '<p style="font-family:monospace;font-size:9.5px;letter-spacing:.18em;color:#3fd2c0">'+(E.done||"CASE COMPLETE")+'</p>'+
    '<small>'+(E.tail||"")+'</small>'+
    '<div><button class="restart" id="replayCase">重玩本案</button></div></div>';
  var d2=document.createElement("div"); d2.id="end"; d2.innerHTML=html;
  document.body.appendChild(d2);
  var pb=d2.querySelector("#playConfess");
  if(pb&&E.evi)pb.onclick=function(){
    if(pb.dataset.playing)return;
    pb.dataset.playing="1"; pb.textContent="▮ PLAYING …";
    voice(E.evi.voice,1,function(){
      pb.dataset.playing=""; pb.textContent="↺ PLAY IT AGAIN";
    });
  };
  var tc=d2.querySelector("#toCases");
  tc.onclick=openMenu;
  var nextBtn=d2.querySelector("#nextCase");
  if(nextBtn)nextBtn.onclick=function(){startCase(next.id)};
  d2.querySelector("#replayCase").onclick=function(){startCase(CASE.id,true)};
  d2.addEventListener("click",function(ev){
    var sw=ev.target.getAttribute&&ev.target.getAttribute("data-say");
    if(sw){ev.stopPropagation();say(sw);}
  });
  audioLater(function(){sfx("open")},600);
}

/* ============ hints ============ */
var HINTS=[
 "Touch everything you can reach: the desk, the cabinet, the clock.",
 "The bottom drawer is open and one page is torn loose. Take it, then open it from your pockets.",
 "The page has a name and a minute. So does the wall.",
 "The briefcase tag says a room number. Three digits.",
 "This desk has no deck. Take the cassette through the door.",
 "The rack room is dark in the corners. One socket in the breaker panel is empty; the fuses are in a tin on the bench.",
 "With power on, that hatch in the floor is not just a hatch.",
 "In the archive, the open drawer holds a thin file with a face in it.",
 "The minute and the recording are in your case file.",
 "打开推理板，看哪一题还没有结论。题目下方会指出可以去哪里调查。",
 "把确认的结论带到档案室，点击软木板，出示能解释断讯手法和门禁归属的两条证据。"
];
$("#hintBtn").addEventListener("click",function(e){
  e.stopPropagation();
  var i=0;
  if(CASE&&CASE.hintIndex){ i=CASE.hintIndex(); }
  else{
    if(S.seen["studio.cabinet"])i=1;
    if(S.items.indexOf("page")>=0)i=2;
    if(S.clues.li)i=3;
    if(S.flags.brief)i=4;
    if(S.room==="rack"||S.flags.power)i=5;
    if(S.flags.power)i=6;
    if(S.room==="archive")i=7;
    if(S.clues.file&&S.clues.tape)i=8;
    if(i===8&&deductionCount()<CASE.inference.rules.length)i=9;
    if(deductionCount()===CASE.inference.rules.length)i=10;
  }
  var hint=HINTS[Math.min(i,HINTS.length-1)];
  if(hint!==S.lastHint)S.hintN++;
  S.lastHint=hint;
  note("提示已记入证据簿。");
  openNotes();
});

/* ============ misc ============ */
$("#zhBtn").addEventListener("click",function(e){
  e.stopPropagation(); S.zh=!S.zh;
  this.classList.toggle("on",S.zh);
  objZh.classList.toggle("hidden",!S.zh);
});
function openNotes(){
  renderNotes();
  $("#notes").classList.remove("hidden");
  $("#noteList").scrollTop=0;
  toastEl.classList.remove("on");
  $("#notesTitle").focus();
}
$("#evidenceBtn").addEventListener("click",function(e){e.stopPropagation();openNotes()});
function closeNotes(){
  $("#notes").classList.add("hidden");
  $("#evidenceBtn").focus();
}
$("#noteClose").addEventListener("click",function(e){e.stopPropagation();closeNotes()});
$("#notes").addEventListener("click",function(e){if(e.target.id==="notes")closeNotes()});
$("#notes").addEventListener("keydown",function(e){if(e.key==="Escape")closeNotes()});
$("#vocabBtn").addEventListener("click",function(e){e.stopPropagation();openWordbook()});
$("#mapBtn").addEventListener("click",function(e){e.stopPropagation();openMap()});
$("#mapClose").addEventListener("click",function(e){e.stopPropagation();$("#map").classList.add("hidden")});
$("#map").addEventListener("click",function(e){if(e.target.id==="map")$("#map").classList.add("hidden")});

var tt;
function toast(t){
  toastEl.textContent=t; toastEl.classList.add("on");
  clearTimeout(tt); tt=setTimeout(function(){toastEl.classList.remove("on")},2400);
}
function note(t){$("#statusNote").textContent=t}

/* clock */
setInterval(function(){
  if(!S)return;
  var s=Math.floor(caseTime()/1000);
  $("#timeTag").textContent=String(Math.floor(s/60)).padStart(2,"0")+":"+String(s%60).padStart(2,"0");
},1000);

/* ============ cases ============ */
var ENDING1={
 h2:"THE DOOR OPENS AT 00:47",
 en:"Shen Li signed out at 00:46 and stayed. At 00:47 she pulled channel three down and took thirty seconds of her own voice off the air — a confession the station had already heard. The cart behind the fader kept the only copy; she wound it into the case on the desk, locked the room from the corridor side, and left you in it. A room with a man in it is a room nobody walks into before morning.",
 zh:"沈黎 00:46 签退却没走。00:47 她把三路推子拉到底，从直播里拿走了自己三十秒的话——一句台里已经听见了的自白。推子后面那台卡座留下了唯一一份拷贝，她把带子卷进桌上那只公文箱，从走廊一侧锁上房间，把你留在了里面。屋里有个人的房间，天亮之前没人会推门进来。",
 evi:{t:"RECOVERED · THE THIRTY SECONDS",
   en:"“Twelve forty-six. This is Shen Li, in studio one. Nobody's in the corridor, so I'll say it once. The station pulled the water plant story because of who it embarrassed. They asked me to sign the version that wasn't true. I signed it. Then I couldn't. If anyone is still listening — I'm sorry. I'm leaving this tape running. It's the only thing in this building that doesn't lie.”",
   zh:"“十二点四十六分。我是沈黎，在一号播音间。走廊上没人，所以我只说一次。电台撤了水厂那篇稿子，因为它让某些人难看。他们要我在不实的版本上签字，我签了，然后我做不到。如果零点后还有人听——对不起。我把带子留着，这栋楼里只有它不说谎。”",
   btn:"▶ PLAY THE LAST MINUTE", voice:"shenli-confess"},
 done:"CASE 01 COMPLETE",
 tail:"第二案在楼下两层。有人接起了一条本该断掉的热线。"
};

var R2={
 booth:{
  tag:"CASE 02 · THE BOOTH",
  img:IMG("s2-booth.jpg"),
  intro:{en:"The lock clicked behind you and the red light over the glass is still burning: the show is going out with nobody in the chair. Four digits on that door. Somewhere on this desk is the number, and somewhere on this desk is the reason a dead line rang at 00:47.",
         zh:"锁在你身后咔了一声，玻璃上方那盏红灯还亮着：节目还在播，椅子上没有人。门上是四位数字。这桌上有那个号码，也有那条死线为什么在 00:47 响起来的原因。"},
  hs:[
  {id:"door",x:0,y:0,w:8,h:100,name:"THE BOOTH DOOR",
   en:"Steel, no handle on this side. A four-digit keypad beside the frame, and a red light that is not going out.",
   zh:"钢门，这一侧没有把手。门框边上四位键盘，一盏红灯不会灭。",
   key:{code:"0413",len:4,title:"BOOTH DOOR · KEYPAD",sub:"Four digits. The red light waits.",fail:"REJECTED · the light stays red",onOk:"go",to:"switcher"}},
  {id:"onair",x:67,y:5,w:12,h:13,name:"THE ON AIR LAMP",
   en:"Still red. The transmitter has no idea the room is empty — it is still pushing a dead phone line out to a few thousand insomniacs.",
   zh:"还是红的。发射机不知道这间房是空的——它还在把一条死掉的电话线，推给几千个失眠的人。"},
  {id:"window",x:57,y:18,w:34,h:42,name:"THE GLASS",
   en:"The control room on the other side: a chair pushed back, one monitor still glowing, its level meter lying flat. Nobody has been in there for hours.",
   zh:"玻璃那边的导播间：椅子推开着，一台监视器还亮着，电平表一条直线。几个小时没人进去了。"},
  {id:"mic",x:63,y:41,w:7,h:14,name:"THE MIC",
   en:"Live, and pointed at an empty chair. Every few seconds the line clicks, the way silence clicks on air.",
   zh:"开着，对着空椅子。每隔几秒线路咔一声，直播里的安静就是这种声音。"},
  {id:"console",x:43,y:56,w:19,h:13,name:"THE CONSOLE",
   en:"The phone fader feeds line four to air. The signed console slip reads: 00:47, LINE 4 TO AIR, authorised operator ALAN WU.",
   zh:"电话推子接着四号线。控制台旁夹着一张手写签条：00:47，四号线送入直播，授权操作员 ALAN WU。",clue:"broadcast",retroactiveClue:true},
  {id:"phone",img:IMG("zs2-phone.jpg"),x:61,y:57,w:9,h:9,name:"THE HOTLINE PHONE",
   en:"The handset is off the hook, lying across the desk. Every line button is dark except one: LINE 4. That line was cut in 2004, the year the switch room was sealed.",
   zh:"听筒没挂，横在桌上。所有线路键都是暗的，只有一颗亮着：4 号线。那条线 2004 年就切了——总机房封起来的那一年。",clue:"line4"},
  {id:"mug",x:67,y:56,w:6,h:7.5,name:"THE MUG",
   en:"Cold, half full, a skin on the surface. Somebody put it down hours ago and never came back for it.",
   zh:"凉了，剩一半，表面结了层皮。几小时前放下，就没再回来拿。"},
  {id:"log",img:IMG("zs2-log.jpg"),x:30,y:64,w:21,h:10,name:"THE CALL LOG",
   en:"Tonight's log, in pencil. 00:47 — LINE 4 — 04:13 — no number, no name. The row is underlined twice, hard enough to tear the paper.",
   zh:"今晚的通话记录，铅笔写的。00:47——4 号线——04:13——没有号码，没有名字。那一行被划了两道，用力到把纸划破。",clue:"log"},
  {id:"sheet",img:IMG("zs2-sheet.jpg"),x:86,y:66,w:14,h:10,name:"THE SHIFT SHEET",
   en:"Taped to the side of the cabinet: 22:10 — ALAN WU — NIGHT LINE. Under it a name scratched out so hard the paper tore: K. ADEYEMI — PRODUCER. The clip above is empty; a photograph used to hang there.",
   zh:"贴在档案柜侧面：22:10——ALAN WU——夜间热线。下面一个名字被划得纸都破了：K. ADEYEMI——导播。上面的回形针是空的，原来挂着一张照片。",clue:"karen"},
  {id:"bin",img:IMG("zs2-bin.jpg"),x:87,y:79,w:13,h:15,name:"THE BIN",
   en:"A metal bin pushed against the cabinet. Crumpled script pages, and one cassette standing up in them with a strip of white tape on the spine. Nobody throws a tape away by accident.",
   zh:"金属垃圾桶顶在柜边。揉皱的稿纸，中间立着一盘磁带，脊上贴着白胶带。没人会“不小心”扔掉一盘带子。",
   take:{id:"tape2",label:"▤ CASSETTE · LINE 4"}},
  {id:"chair",x:70,y:63,w:14,h:19,name:"THE CHAIR",
   en:"Pushed back and turned slightly toward the glass, as if whoever sat here stood up in a hurry and did not push it in.",
   zh:"往后推开，略微转向玻璃那边，像是坐在这儿的人匆忙站起来，没把椅子推回去。"}
  ]
 },
 switcher:{
  tag:"CASE 02 · SWITCH ROOM",
  img:IMG("s2-switch.jpg"),
  intro:{en:"A corridor of frames, humming at mains frequency. Every line in this building passes through this room — including the ones that are supposed to be dead.",
         zh:"一列列机架，嗡着市电的频率。这栋楼每一条线都从这间房过——包括那些本该断了很久的。"},
  hs:[
  {id:"back",x:24,y:26,w:6,h:26,name:"THE DOOR BACK",
   en:"The way you came. It opens from this side.",
   zh:"来路。这一侧能开。",enter:"booth"},
  {id:"frame",img:IMG("zs2-frame.jpg"),x:0,y:20,w:20,h:50,name:"THE LINE FRAME",
   en:"Hundreds of wires, every one original except line four. It has been spliced by hand: fresh copper, black tape, a soldering scar still bright. Somebody brought a dead line back and told nobody.",
   zh:"几百根线，除了 4 号线全是原装的。它是手工复接的：新铜线、黑胶带、焊点还亮着。有人把一条死线接活了，谁也没告诉。",clue:"splice"},
  {id:"deck",x:62,y:42,w:10,h:14,name:"THE SPARE DECK",
   en:"Counter stopped at 04:13. A black lead runs from AUDIO OUT to the indoor side of line four, ahead of the booth fader.",
   zh:"计数器停在 04:13。一根黑线从音频输出接到四号线的楼内侧，在直播间的推子之前。",clue:"deckroute",retroactiveClue:true},
  {id:"label",x:30,y:33,w:6,h:8,name:"THE LINE CARD",
   en:"A card in a slot: 4 — DEAD — 2004 — DO NOT RECONNECT. The ink is old. The dust on the card has been wiped off in one place, by a thumb.",
   zh:"槽里一张卡：4 号线——已断——2004——禁止复接。字是旧的，卡上的灰被拇指擦掉了一块。"},
  {id:"board",x:29,y:41,w:13,h:15,name:"THE LINE MAP",
   en:"A pin board bolted to the frame with the whole building on it. Line four runs from this rack to the booth, and then out of the building — to a flat that was emptied six years ago.",
   zh:"钉在机架上的一块线路板，画着整栋楼。4 号线从这个机架通到直播间，再通出楼——通到六年前就搬空的那间公寓。",act:"board"},
  {id:"bulb",x:46,y:13,w:6,h:9,name:"THE BULB",
   en:"One bulb for the whole room, on long enough to warm the dust.",
   zh:"整间房就一盏灯泡，亮得够久，把灰都烤热了。"},
  {id:"rack",x:74,y:18,w:24,h:56,name:"THE RIGHT RACK",
   en:"More frames, floor to ceiling, every pair punched down by hand. The labels are typed, then corrected in pencil, then corrected again.",
   zh:"更多机架，顶天立地，每一对线都是手工打上去的。标签是打字的，后来用铅笔改，再改一遍。"}
  ]
 }
};
var C2={
 broadcast:["THE CONSOLE SLIP","00:47 · LINE 4 TO AIR · authorised operator ALAN WU.","00:47，四号线送入直播，授权操作员 ALAN WU。"],
 deckroute:["THE DECK OUTPUT","Audio out runs to line four, on the inside of the cut.","卡座的音频输出接着四号线，在外线剪口的楼内侧。"],
 line4:["LINE 4","Lit, warm, and officially dead since 2004.","4 号线：亮着、温的，官方记录 2004 年就断了。"],
 log:["THE CALL LOG","00:47 · LINE 4 · 04:13 · no number.","00:47 · 4 号线 · 04:13 · 没有号码。"],
 karen:["K. ADEYEMI","Producer, scratched off the sheet hard enough to tear it.","导播，名字被划到把纸划破。"],
 splice:["THE SPLICE","Line four rewired by hand — new copper, black tape, a bright solder scar.","4 号线被手工复接：新铜线、黑胶带、焊点还亮。"],
 voice:["THE CALLER","A woman, close to the phone, with the station's own jingle behind her.","一个女人贴着话筒说话，背景是电台自己的台呼。"],
 tape2:["THE TAPE","A C60 from the bin, recorded over something older.","垃圾桶里的 C60，盖着更早的录音。"]
};

var H2=[
 "Everything on that desk is a telephone. Start with the one that is off the hook.",
 "The log has a duration beside the time. Four digits, and the door wants four.",
 "Line four was cut in 2004. In the switch room, look at how it is connected now.",
 "There is a cassette in the bin. The deck in the switch room can play it.",
 "The shift sheet has a name scratched out. That name is not the caller.",
 "Open the deduction board to connect the recording, wiring and console records. Submit at the line map."
];

var SU2=[
 {id:"alan",name:"ALAN WU",desc:"Host. On air at 00:47, and the only voice the console was listening to.",right:true},
 {id:"karen",name:"K. ADEYEMI",desc:"Producer. Off the roster six years. Her voice is on the tape.",
  why:"That voice is on the tape. A tape cannot pick up a phone, and a woman who left six years ago did not walk in tonight."},
 {id:"ma",name:"MA",desc:"Switch-room engineer, retired 2011. His tools are still in the room.",
  why:"Ma retired in 2011 and his tools never left the room. The splice is two weeks old. Somebody used them; it was not him."}
];

var ENDING2={
 h2:"THE LINE OPENS AT 04:13",
 en:"Alan Wu spliced line four back to life two weeks ago, with tools from the switch room and keys that were never returned. At 00:47 he fed a six-year-old tape into a dead line and took the call on air: a ghost, for the ratings. But the tape in the bin is not a prop. It is K. Adeyemi's last recording, made in this building the night she stopped coming to work. He locked the booth from the control side while you were reading the log.",
 zh:"两周前，Alan Wu 用总机房的工具、一套没还回去的钥匙，把 4 号线接活了。00:47 他把一盘六年前的带子送进这条死线，然后在节目里“接听”了那通电话：一个为了收听率造出来的鬼。但垃圾桶里那盘带子不是道具。那是 K. Adeyemi 在这栋楼里最后一次录音，就在她不再来上班的那一夜。他从导播间一侧把门锁上，那会儿你正在看那本记录。",
 evi:{t:"RECOVERED · SIDE B",
   en:"“Alan, it's Karen. I'm in the booth with the tape you asked me to cut. I'm not going to cut it. If you run this, run it straight, with my name on it. If you don't — I'll be gone before the shift ends, and you can explain the silence.”",
   zh:"“Alan，我是 Karen。我在直播间，手里是你让我剪的那盘带子。我不剪。你要播就原样播，署我的名字。你要是不播——交班前我就走了，剩下的空白你自己解释。”",
   btn:"▶ PLAY THE CALL", voice:"s2-caller"},
 done:"CASE 02 COMPLETE",
 tail:"Two rooms, six clues, one call. What was cut in 2004 was not the line.<br>两间房、六条线索、一通电话。2004 年被剪断的，不是那条线。"
};

/* ================= CASE 03 · THE FACE IN THE FIXER ================= */
var R3={
 shop:{
  tag:"CASE 03 · THE SHOP",
  img:IMG("s3-shop.jpg"),
  intro:{en:"The shutter came down at six and the agent bolted the street door from the outside. You are here to catalogue a dead man's shop: the green lamp is still burning, and the wall is full of people who stopped ageing in 1963.",
         zh:"六点卷帘落下，中介从外面把临街的门插上了。你来做一家死者的店面的清点：绿台灯还亮着，满墙都是 1963 年就停止变老的人。"},
  hs:[
  {id:"faces",x:0,y:0,w:47,h:60,name:"THE WALL OF FACES",
   en:"Studio portraits, every one numbered in the corner. Halfway up, one frame is turned to the wall. The glass on the front is dusty; the back of the frame is clean. Somebody turned it recently.",
   zh:"摄影棚肖像，每张角落都编了号。半墙处有一幅被翻过去面朝墙。正面玻璃一层灰，相框背面却是干净的。最近才翻的。"},
  {id:"lamp",x:42.5,y:45,w:8,h:15,name:"THE BANKER'S LAMP",
   en:"A green glass shade, still lit. The shop has been shut for thirty years and somebody is still paying for the electricity.",
   zh:"绿色玻璃灯罩，还亮着。店关了三十年，还有人一直在交电费。"},
  {id:"window",x:46,y:23,w:11,h:52,name:"THE WINDOW",
   en:"Rain on the glass, and an empty street. The shutter outside goes all the way down to the pavement.",
   zh:"玻璃上是雨，街上是空的。外面的卷帘一直落到人行道。"},
  {id:"door",x:57,y:23,w:21,h:54,name:"THE STREET DOOR",
   en:"Steel grille, a mortice lock, and the agent's bolt on the outside. It does not open from in here.",
   zh:"钢栅、暗锁，中介的插销在外面。从里面打不开。"},
  {id:"cabinet",img:IMG("z3-cab.jpg"),x:84,y:8,w:16,h:78,name:"THE NEGATIVE CABINET",
   en:"A steel cabinet of small drawers, brass holders reading 1958, 1959, 1960. A card taped to the side says: COMBINATION — THE YEAR WE OPENED. Four dials sit under it.",
   zh:"一只钢制小抽屉柜，铜牌上写着 1958、1959、1960。侧面贴着一张卡：密码——我们开业那年。下面有四个拨盘。",
   key:{code:"1931",len:4,title:"NEGATIVE CABINET · DIALS",sub:"Four digits. The card tells you where they are written.",fail:"The dials spring back. Wrong.",onOk:function(){openCab3()}}},
  {id:"register",x:0,y:50,w:14,h:26,name:"THE TILL",
   en:"A brass till with the drawer out. Receipts, a rubber stamp, and the smell of old pennies.",
   zh:"黄铜收银机，抽屉开着。收据、一枚橡皮章，还有旧铜板的味道。"},
  {id:"ledger",x:2,y:77,w:12,h:12,name:"THE RENT LEDGER",
   en:"Under the till: rooms upstairs, let by the week, every line in cash and initialled E.K. The last entry is dated the week of the fire.",
   zh:"收银机下面：楼上房间按周出租，每一行都是现金，署名 E.K.。最后一行写在火灾那一周。",
   clue:"ledger"},
  {id:"counter",x:19,y:79,w:31,h:18,name:"THE COUNTER",
   en:"Cleared, except for the lamp. Enough flat wood to lay a case out on.",
   zh:"收拾干净了，只剩台灯。木板够平够大，可以把一桩案子摊开。",
   act:"board"},
  {id:"case",x:23,y:59,w:29,h:23,name:"THE DISPLAY CASE",
   en:"Prints nobody ever came back for: a wedding, a christening, a man in uniform. One envelope is addressed and stamped — MISS M. HALLORAN — and it was never posted.",
   zh:"没人回来取的相片：一场婚礼、一次洗礼、一个穿制服的男人。有一只信封写了地址、贴了邮票——MISS M. HALLORAN——却从没寄出。"},
  {id:"backdoor",x:78.5,y:3,w:6,h:92,name:"THE BACK DOOR",
   en:"A narrow door wedged between the window and the cabinet, its glass painted over from the inside. Cold air comes under it, and it smells of fixer. The dark room.",
   zh:"一扇窄门挤在窗和柜子之间，玻璃从里面涂死了。门下透出凉气，一股定影液的味道。暗房。",enter:"dark"}
  ]
 },
 dark:{
  tag:"CASE 03 · THE DARK ROOM",
  img:IMG("s3-dark.jpg"),
  intro:{en:"Red light, and a smell like vinegar. Nothing has been touched in here since the night the shop closed — the enlarger is still switched on at the wall.",
         zh:"红光，还有一股醋味。从关店那一夜起，这里什么都没被动过——放大机的插头还插在墙上。"},
  hs:[
  {id:"line",img:IMG("z3-line.jpg"),x:29,y:2,w:55,h:19,name:"THE DRYING LINE",
   en:"Strips of 35mm pegged along a wire, each dated in pencil. One peg is empty, and the wire is still swinging.",
   zh:"铁丝上夹着一条条 35mm 底片，都用铅笔标了日期。有一个夹子空着，铁丝还在晃。"},
  {id:"safelight",x:27.5,y:19.5,w:7.5,h:11,name:"THE SAFELIGHT",
   en:"The red lamp. Hot against the back of your hand — it has been on so long the shade is scorched.",
   zh:"红灯。手背贴上去是热的——亮得太久，灯罩都烤焦了。"},
  {id:"shelf",x:0,y:21,w:23,h:9,name:"THE CHEMISTRY SHELF",
   en:"Bottles of developer and fixer, every label in the same small hand. One bottle is newer than the rest.",
   zh:"显影液、定影液的瓶子，每个标签都是同一种小字。有一瓶比其余的新。"},
  {id:"sink",x:3,y:46,w:24,h:27,name:"THE SINK",
   en:"A deep enamel sink, brown at the drain. The tap drips once every four seconds, and has been doing it for thirty years.",
   zh:"一只深搪瓷水槽，排水口锈成褐色。龙头每四秒滴一下，滴了三十年。"},
  {id:"clock",x:57,y:24,w:6.5,h:9,name:"THE TIMER",
   en:"A darkroom timer, stopped at 04:10. The hands are bent, as though somebody hit it with the heel of a hand.",
   zh:"暗房计时器，停在 04:10。指针是弯的，像被人用手掌根砸过。",
   clue:"time"},
  {id:"door",x:67.5,y:14,w:21,h:76,name:"THE LIGHT TRAP",
   en:"The way back to the shop, through two black curtains.",
   zh:"回店堂的路，要穿过两层黑帘。",enter:"shop"},
  {id:"enlarger",img:IMG("z3-enlarger.jpg"),x:41.5,y:33,w:18,h:37,name:"THE ENLARGER",
   en:"An old condenser enlarger on a brass column. The negative carrier is empty, and there is a clean rectangle in the dust where a strip used to sit.",
   zh:"黄铜立柱上的老式聚光放大机。底片夹是空的，灰尘里留着一道干净的方块——那里原本夹着一条底片。"},
  {id:"trays",img:IMG("z3-trays.jpg"),x:17,y:73,w:41,h:19,name:"THE TRAYS",
   en:"Developer, stop, fixer. In the last one, face down, a print somebody left in the bath. Thirty years in the fixer and it has not fogged.",
   zh:"显影、停显、定影。最后一个盘子里扣着一张相纸，有人洗到一半就走了。在定影液里泡了三十年，居然没灰化。",
   take:{id:"print",label:"▣ THE PRINT"}},
  {id:"paper",x:25,y:34,w:7,h:11,name:"THE PAPER SAFE",
   en:"A paper cabinet, scorched inside. The letterhead reads HALLORAN & CO. — LICENSED 1931. A copy of the fire officer's report is pinned to the side: fire began here; the rear door had to be forced from the alley.",
   zh:"放相纸的壁柜，里面熏黑了。信笺上是 HALLORAN & CO.——1931 年获批营业。旁边钉着消防记录的副本：火从这个柜子起，后门是消防员从巷子里撬开的。",clue:"fire",retroactiveClue:true}
  ]
 }
};
var C3={
 fire:["THE FIRE OFFICER'S REPORT","The paper cabinet burned first. The fire crew forced the rear door from the alley.","相纸柜最先烧起来。消防员从后巷撬开后门。"],
 ledger:["THE RENT LEDGER","Upstairs rooms, cash, E.K. on every line. The last entry is the week of the fire.","楼上房间，现金，每行都是 E.K.。最后一行就在火灾那一周。"],
 time:["04:10","The timer stopped at 04:10.","计时器停在 04:10。"],
 watcher:["THE MATCHING PORTRAIT","The man in the wet print has the patched collar and stance of the man in portrait 58-12.","湿相片里的男人，领口补丁和站姿都对得上墙上编号 58-12 的肖像。"],
 frame:["TWO MEN, ONE BOX","Dan in the doorway. A man with a patched coat collar carries the strongbox out. Frame edge: 04:10.","丹站在门里，抱着钱箱出去的男人，外套领口有一块补丁。底片边缘标着 04:10。"],
 kessler:["E. KESSLER","Client index: sitting 58-12, E. Kessler, landlord.","客户卡：肖像编号 58-12，E. Kessler，房东。"],
 neg:["DO NOT PRINT","An envelope dated 04 NOV 1963, marked DO NOT PRINT.","一只标着 1963 年 11 月 4 日的信封，写着“禁止冲洗”。"]
};
var H3=[
 "The shop is one room. The reason for all of it is in the red light, behind the curtain.",
 "In the dark room: a wire of drying film, a timer, and a wall cabinet with letterhead in it.",
 "The cabinet card asks for the year the shop opened. The letterhead answers it: 1931.",
 "Open the 1963 drawer. Take the strip out of the envelope marked DO NOT PRINT.",
 "The enlarger's carrier is empty. Feed the strip into it and bring the lamp up.",
 "There is a print face down in the fixer. Take it, then hold it up to the wall of faces.",
 "Connect the photo, fire scene and portrait records on the deduction board. Submit at the shop counter."
];
var SU3=[
 {id:"kessler",name:"ED KESSLER",desc:"Landlord. Owns this building. Still collects the rent.",right:true},
 {id:"mira",name:"MIRA HALLORAN",desc:"The photographer's daughter. Nineteen the year of the fire.",
  why:"Mira was in the county hospital that night — her admission card is still folded in the ledger. And the figure in the doorway is six inches too tall for her."},
 {id:"tommy",name:"TOMMY RUE",desc:"Lab boy, sixteen then. Keeps the camera shop on the corner now.",
  why:"Tommy signed off at six and was asleep at his mother's by eight. The frame was exposed at 04:10, and a sixteen-year-old is not the man in that coat."}
];
var ENDING3={
 h2:"THE LAST FRAME",
 en:"Ed Kessler let the upstairs rooms by the week for cash, and kept two sets of books. Dan Halloran photographed him carrying the strongbox out of the dark room at 04:10. Kessler shut the light trap from the outside and set the paper store alight. Dan died ten feet from a door he could not open. His sister signed herself out of the ward at first light and came straight here with the fire officer; she found the strip in his hand — and never printed it — printing it meant saying out loud what her brother died for, and Kessler still owns the roof.",
 zh:"Ed Kessler 把楼上房间按周出租、只收现金，账做了两套。04:10，Dan Halloran 拍到他抱着钱箱走出暗房。Kessler 从外面别死遮光门，点着了相纸库。Dan 死在离那扇门十英尺的地方——他打不开。天刚亮，他妹妹自己签了退院，跟着消防官走进那间暗房，在哥哥手里找到那条底片，三十年没洗——洗出来就等于把哥哥为什么死说出口，而 Kessler 还握着这屋顶。",
 evi:{t:"THE LAST FRAME · AS PRINTED",
   en:"Two men, one doorway. The one going out carries the strongbox under his arm and does not look back. The one staying is half turned toward the lens, and his mouth is open, as if he is about to say a name. The frame edge is burned with 04:10.",
   zh:"两个人，一道门。出去的那个腋下夹着钱箱，没有回头。留下的那个半侧着身对着镜头，嘴张着，像正要说出一个名字。底片边缘烧着 04:10。",
   btn:"▶ PLAY HIS OWN ACCOUNT", voice:"s3-kessler"},
 done:"CASE 03 COMPLETE",
 tail:"Two rooms, six clues, one negative. CASE 04 leaves from platform two at 02:14.<br>两间房、六条线索、一条底片。第四案从二号站台 02:14 发车。"
};

/* ================= CASE 04 · THE MAN WHO GOT OFF ================= */
var R4={
 comp:{
  tag:"CASE 04 · THE SLEEPING CAR",
  img:IMG("s4-comp.jpg"),
  intro:{en:"You wake because the train has stopped. Not slowed — stopped, in open country, engine running, at 02:14. Berth nine is empty. The suitcase above it is still strapped to the rack.",
         zh:"你醒过来，是因为车停了。不是减速——是停在旷野里，引擎还转着，02:14。九号铺空着。上面那只行李箱还绑在行李架上。"},
  hs:[
  {id:"door",x:0,y:0,w:13,h:93,name:"THE CORRIDOR DOOR",
   en:"The door to the corridor. It will not latch; the conductor's key is still in the lock, on the far side.",
   zh:"通走廊的门。锁不上——列车员的钥匙还插在锁里，在另一侧。",enter:"service"},
  {id:"mirror",x:19.5,y:18,w:12,h:23,name:"THE MIRROR",
   en:"A shaving mirror, still fogged at one edge. A comb with two hairs in it, and a razor, dry.",
   zh:"刮脸镜，一边还蒙着雾。梳子上有两根头发，剃刀是干的。"},
  {id:"basin",x:19,y:52,w:14,h:14,name:"THE BASIN",
   en:"Water still in it, gone cold. A glass on the rim with a thumbnail of whisky left in the bottom.",
   zh:"盆里还有水，凉透了。杯沿上搁着一只杯子，杯底剩一口威士忌。"},
  {id:"window",x:38,y:18,w:18,h:35,name:"THE WINDOW",
   en:"Open country, black. One farm light a long way off, and it is not moving. Neither is the train.",
   zh:"旷野，一片黑。很远的地方有一盏农场灯，不动。车也不动。"},
  {id:"suitcase",img:IMG("z4-case.jpg"),x:61,y:1,w:17,h:26,name:"THE SUITCASE",
   en:"A leather case, strapped down. Four brass dials on the lock, and a strip of tape on the lid with a pencil line: THE MINUTE IT STOPPED.",
   zh:"一只皮箱，绑带扣着。锁上是四个铜拨盘，箱盖贴着一条胶布，铅笔写着：停下的那一分钟。",
   key:{code:"0214",len:4,title:"SUITCASE · DIALS",sub:"Four digits. The tape tells you where to look.",fail:"The dials will not sit. Wrong.",onOk:function(){openCase4()}}},
  {id:"lamp",x:62.5,y:40,w:6,h:10,name:"THE READING LAMP",
   en:"A brass lamp, switched on, angled at a berth nobody is in.",
   zh:"黄铜台灯，开着，照着空无一人的铺位。"},
  {id:"berth",x:47,y:53,w:53,h:41,name:"THE BERTH",
   en:"Turned down and never slept in. The pillow still has its laundry crease.",
   zh:"被子掀开，却没人睡过。枕头上还留着浆洗的折痕。"},
  {id:"ticket",x:19,y:83,w:16,h:11,name:"THE TICKET",
   en:"A ticket on the floor, second class. Punched at FALKEN — a station that closed in 1998. The date on it is today.",
   zh:"地上的一张二等座票。剪票口是 FALKEN——那个站 1998 年就关了。票上的日期是今天。",
   clue:"ticket"},
  {id:"plate",x:83,y:30,w:8,h:8,name:"THE CARRIAGE PLATE",
   en:"Brass: CAR 9 · BERTH 9. Somebody has scratched the 9 nearly through the metal.",
   zh:"铜牌：CAR 9 · BERTH 9。有人把那个 9 刮得几乎穿透金属。"}
  ]
 },
 service:{
  tag:"CASE 04 · THE SERVICE CAR",
  img:IMG("s4-service.jpg"),
  intro:{en:"The luggage van, lit by one oil lamp. Trunks, mail sacks, a stove, and a desk where the paperwork of the whole train ends up.",
         zh:"行李车，只靠一盏油灯。箱子、邮袋、一只炉子，还有一张桌子——整列车的纸都堆在那儿。"},
  hs:[
  {id:"back",x:0,y:1,w:8,h:38,name:"THE DOOR BACK",
   en:"Back to the sleeping car.",
   zh:"回卧铺车厢。",enter:"comp"},
  {id:"wheel",x:0,y:42,w:15,h:40,name:"THE BRAKE WHEEL",
   en:"The handbrake wheel, chalked 3 by the last man who set it. The chalk is fresh on the rim.",
   zh:"手制动轮，上一次操作的人用粉笔写了个 3。粉笔灰还新。"},
  {id:"desk",x:28,y:58,w:19,h:19,name:"THE CONDUCTOR'S DESK",
   en:"A narrow desk: lamp, cup ring, and room enough to lay a file out flat.",
   zh:"一张窄桌：台灯、杯印，和足够摊开一份案卷的地方。",
   act:"board"},
  {id:"log",img:IMG("z4-log.jpg"),x:32,y:63,w:14,h:7,name:"THE BRAKE LOG",
   en:"Open at tonight. 02:14 — brake applied. 02:18 — released. Station: a dash. Signed: MAREK. Four minutes, in the middle of nowhere.",
   zh:"翻在今晚。02:14——制动。02:18——松开。车站：一道横线。签名：MAREK。四分钟，停在荒地里。",
   clue:"marek"},
  {id:"spike",img:IMG("z4-spike.jpg"),x:30,y:44,w:5.5,h:16,name:"THE SPIKE",
   en:"A spike of telegram slips. The top one is torn open and never filed: MAREK. THE WITNESS MUST NOT REACH THE HEARING. BURN THIS.",
   zh:"一根电报纸签。最上面那张被拆开，也没归档：MAREK。证人不能到达听证会。看完烧掉。",
   clue:"wire"},
  {id:"lantern",x:48,y:6,w:6,h:12,name:"THE LANTERN",
   en:"An oil lantern, trimmed, burning low. The only light in the car.",
   zh:"一盏油灯，灯芯修过，火很小。这节车唯一的光。"},
  {id:"stove",x:44,y:57,w:10,h:22,name:"THE STOVE",
   en:"An iron stove, still warm. A kettle on it, and a smell of coal.",
   zh:"铁炉子，还温着。上面坐着一只水壶，一股煤味。"},
  {id:"seal",img:IMG("z4-seal.jpg"),x:44,y:23,w:15,h:33,name:"THE REAR DOOR",
   en:"Chained and sealed. The lead seal is stamped 4471. The manifest pinned beside it says this van was sealed as 4472.",
   zh:"上了链、加了铅封。铅封上压着 4471。旁边钉着的清单写着：这节车封的是 4472。",
   clue:"seal"},
  {id:"shelves",img:IMG("z4-rack.jpg"),x:61,y:3,w:22,h:60,name:"THE LUGGAGE RACKS",
   en:"Trunks, every one tagged, every tag in the same hand. The chalked count on the frame is four sacks higher than what is stacked.",
   zh:"箱子，每只都挂了牌，笔迹都一样。架子上的粉笔计数，比实际堆着的多四袋。"},
  {id:"sacks",x:74,y:30,w:26,h:42,name:"THE MAIL SACKS",
   en:"Roped and stacked. One at the back has been opened and tied again, badly, by somebody in a hurry.",
   zh:"捆好堆着。后面有一袋被拆开又重绑过，绑得很糟，是个赶时间的人。"},
  {id:"crate",x:21,y:77,w:15,h:22,name:"THE CRATE",
   en:"Stencilled FALKEN — a station that has not existed for twenty-eight years. Inside: empty bottles, and a folded grey blanket.",
   zh:"箱子上印着 FALKEN——一个消失了二十八年的站。里面是空瓶，和一条折起来的灰毯子。"}
  ]
 }
};
var C4={
 ticket:["THE TICKET","Second class, punched FALKEN. That station closed in 1998.","二等座票，剪票口是 FALKEN。那站 1998 年就关了。"],
 stop:["THE SIGNAL LOG","Page nine: signal 14 at danger at 02:14. The night train stopped at the same minute, short of the signal.","第九页：02:14，14 号信号转为危险。今晚夜车也在同一分钟停下，离信号灯还有一段路。"],
 marek:["MAREK","The brake log is signed in his hand. He is the only man with a key to this van.","制动日志上是他的签名。这节车的钥匙只有他有。"],
 wire:["THE TELEGRAM","“MAREK. The witness must not reach the hearing. Burn this.”","“MAREK。证人不能到达听证会。看完烧掉。”"],
 seal:["THE SEAL","The van's seal reads 4471. The manifest says 4472.","铅封上是 4471，清单上写的是 4472。"],
 file:["THE INQUIRY FILE","Signal 14 failed at Falken junction. Nine dead. Ivo Brandt, witness.","Falken 道岔 14 号信号故障，九人死亡。Ivo Brandt 是证人。"]
};
var H4=[
 "The berth is empty. The suitcase above it is not.",
 "The ticket on the floor was punched at a station that no longer exists — a lie somebody printed before the train left.",
 "The tape on the suitcase says: the minute it stopped. The brake log knows that minute.",
 "The service car is through the corridor door. The log is on the desk, and it is signed.",
 "02:14. Open the case, and read what a witness was carrying.",
 "On the spike: a telegram with the conductor's name on it.",
 "The rear door is chained. Compare the seal number with the manifest beside it.",
 "Check the cab and connect the physical records on the deduction board. Submit at the conductor's desk."
];
var SU4=[
 {id:"marek",name:"CONDUCTOR MAREK",desc:"Sixteen years on this line. The only key to the luggage van.",right:true},
 {id:"hess",name:"DR. HESS",desc:"Berth seven. A physician, travelling to a conference.",
  why:"Hess signed a certificate at 23:10 and was in the dining car at 01:40 with four witnesses. He never went near the van."},
 {id:"lena",name:"LENA VOSS",desc:"Berth eleven. A journalist, travelling the other way.",
  why:"Lena's ticket runs in the opposite direction and her press pass is stamped for the hearing he never reached. She was going to meet him there, not stop him here."}
];
var ENDING4={
 h2:"THE TRAIN STOPPED AT 02:14",
 en:"The railway's lawyers paid Marek to lose a witness before the hearing. He stopped the train on a signal pretext, walked Brandt into the mail van, chained it, and re-sealed it with the wrong tag. Then he wrote a dash in the station column and told the morning report that the man got off at Falken — a station that has been closed for twenty-eight years. The train never stopped. Except that it did, and the seal says so.",
 zh:"铁路公司的律师付钱给 Marek，让一个证人在听证会之前消失。他用“信号故障”作借口把车停下，把 Brandt 带进邮包车，上了链，换错铅封重新封好。然后在“车站”一栏画了一道横线，向早班报告说那人从 Falken 下车了——那个站已经关了二十八年。这趟车从没停过。除了它确实停过，而铅封知道。",
 evi:{t:"VAN MANIFEST · RE-SEALED",
   en:"Seal 4471, van 9, contents: mail, four sacks short. Time of sealing: 02:20. Sealed by: MAREK. Under the carbon, in his own hand, the earlier line is still readable: SEAL 4472 — VAN SEALED 19:40 AT PLATFORM TWO.",
   zh:"铅封 4471，9 号车，内容：邮件，少四袋。施封时间：02:20。施封人：MAREK。复写下层，他原来的笔迹还认得出：铅封 4472——19:40 于二号站台施封。",
   btn:"▶ PLAY THE CONDUCTOR", voice:"s4-marek"},
 done:"CASE 04 COMPLETE",
 tail:"Two cars, six clues, four minutes. CASE 05 is standing in a glasshouse with the rain coming in.<br>两节车厢、六条线索、四分钟。第五案站在一间漏雨的玻璃温室里。"
};

/* ================= CASE 05 · THE ORCHID THAT ISN'T ================= */
var R5={
 green:{
  tag:"CASE 05 · THE GLASSHOUSE",
  img:IMG("s5-green.jpg"),
  intro:{en:"Two in the morning, rain on every pane, and the whole house breathing. The bench is full of orchids under glass bells. One of them is the reason a man is dead.",
         zh:"凌晨两点，每块玻璃上都是雨，整间温室在呼吸。长凳上摆满罩着玻璃钟的兰花。其中一株，是一个男人死掉的原因。"},
  hs:[
  {id:"bench",x:27,y:52,w:42,h:14,name:"THE LONG BENCH",
   en:"In the empty ring is R. Penhale's night glass. A dispensing slip under it reads D-30. The tray docket notes: delivered at 23:20 by M. Penhale.",
   zh:"空出来的湿印里是 R. Penhale 的夜杯。杯底压着一张配药纸，批号 D-30。托盘旁的交接单写着：23:20，M. Penhale 亲送。",clue:"cup",retroactiveClue:true},
  {id:"orchid",img:IMG("z5-orchid.jpg"),x:50,y:36,w:8,h:21,name:"THE ORCHID",
   en:"A magenta orchid under a bell jar, the only colour in the house. The stem is tied to its stake with green wire — not the tarred twine used everywhere else. At the base, in the moss, a blue stain has bled into the fibres.",
   zh:"钟罩下的一株紫红兰花，整间房唯一的颜色。茎用绿色铁丝绑在支杆上——不是别处用的那种涂焦油麻绳。根部的苔藓里，一片蓝渍渗进了纤维。",
   clue:"graft"},
  {id:"tag",img:IMG("z5-tag.jpg"),x:50.5,y:53.5,w:6,h:7,name:"THE ACCESSION TAG",
   en:"A brass tag pushed into the pot: P. BRASSICA — 2478. A cabbage's tag in an orchid's pot, and the stamp in the metal is still bright.",
   zh:"盆里插着一枚铜牌：P. BRASSICA——2478。甘蓝的编号牌插在兰花的盆里，铜上的字还亮着。",
   clue:"tag"},
  {id:"panes",x:40,y:0,w:55,h:28,name:"THE GLASS",
   en:"Rain on the inside of the panes. At shoulder height, a handprint, fingers spread, as if somebody stood here and needed the wall.",
   zh:"雨结在玻璃内侧。齐肩高处有一个手印，五指张开，像是有人站在这儿、需要扶着墙。"},
  {id:"thermo",x:71,y:20,w:5,h:16,name:"THE THERMOMETER",
   en:"Four degrees. Beside it, a chart on a nail, initialled N.A. every hour of the night, always in the same pencil.",
   zh:"四度。旁边钉着一张记录表，整夜每小时签一次 N.A.，铅笔始终是同一支。"},
  {id:"can",x:68,y:45,w:6.5,h:16,name:"THE WATERING CAN",
   en:"Brass, dry inside. The moss in the pots is soaked.",
   zh:"黄铜壶，里面是干的。盆里的苔藓却湿透了。"},
  {id:"ferns",x:20,y:62,w:32,h:28,name:"THE TREE FERNS",
   en:"Dripping. Something has pushed through them recently and left a broken frond hanging.",
   zh:"在滴水。最近有东西从中间挤过去，留下一片断了的叶子挂着。"},
  {id:"aisle",x:0,y:70,w:17,h:30,name:"THE AISLE",
   en:"The gravel aisle runs away under the bench to the potting shed at the end of the house. The shed door stands a hand's width open.",
   zh:"碎石小径从长凳底下一直通到温室尽头的育苗房。那扇门开着一道手掌宽的缝。",enter:"shed"}
  ]
 },
 shed:{
  tag:"CASE 05 · THE POTTING SHED",
  img:IMG("s5-shed.jpg"),
  intro:{en:"Soil, paraffin, and something sweeter underneath. One bulb, a bench, and a grey cabinet with four brass dials and a padlock hasp.",
         zh:"泥土味、煤油味，底下还压着一股甜味。一盏灯泡、一张台子，还有一只灰色铁柜——四个铜拨盘，一个挂锁扣。"},
  hs:[
  {id:"cabinet",img:IMG("z5-cab.jpg"),x:73.5,y:20,w:19,h:33,name:"THE POISON CABINET",
   en:"Grey steel, four brass dials, a padlock hasp. A card in a slot: AYLMER'S RULE — EVERY LOCK CARRIES THE NUMBER OF THE PLANT IT PROTECTS.",
   zh:"灰铁柜，四个铜拨盘，一个挂锁扣。槽里一张卡：AYLMER 的规矩——每把锁都用它所守护的那株植物的编号。",
   key:{code:"2478",len:4,title:"POISON CABINET · DIALS",sub:"Four digits. Aylmer's rule, and a tag out in the glasshouse.",fail:"The hasp does not move. Wrong.",onOk:function(){openCab5()}}},
  {id:"jars",x:9,y:22,w:25,h:13,name:"THE SEED JARS",
   en:"Seed jars in rows, paper labels, numbers. One jar is empty and still labelled.",
   zh:"一排排种子罐，纸标签、编号。有一只空了，标签还在。"},
  {id:"rack",x:51,y:22,w:21,h:24,name:"THE BOTTLE RACK",
   en:"Bottles and jars, each ringed with dust. There is a clean ring with nothing standing in it.",
   zh:"瓶瓶罐罐，每一只周围都是一圈灰。有一圈干净的空位，上面什么都没放。"},
  {id:"tools",x:59,y:13,w:13,h:17,name:"THE HANGING TOOLS",
   en:"Pruning knife, trowel, shears. The knife has been cleaned and oiled, and the soil on the bench under it is dry.",
   zh:"修枝刀、小铲、剪刀。刀被擦过、上了油，下面台子上的土是干的。"},
  {id:"bench",x:39,y:48,w:25,h:18,name:"THE POTTING BENCH",
   en:"Soil swept into a heap at one end, and space enough to lay out a case.",
   zh:"土扫到一头堆着，空出的地方够摊开一桩案子。",
   act:"board"},
  {id:"ledger",img:IMG("z5-ledger.jpg"),x:51,y:52,w:10,h:7,name:"THE GARDEN LEDGER",
   en:"Open at this month. Between the pages, folded twice, a certificate: PENHALE, R. — HEART FAILURE — NO POST-MORTEM. Signed 23:40.",
   zh:"翻在这个月。书页之间夹着一张折了两折的证明：PENHALE, R.——心力衰竭——未做尸检。签署时间 23:40。",
   clue:"heart"},
  {id:"bottle",img:IMG("z5-bottle.jpg"),x:59.5,y:46.5,w:6,h:10,name:"THE BROWN BOTTLE",
   en:"Dark glass, nearly empty, cork beside it. The label is handwritten, and the handwriting has been gone over twice.",
   zh:"深色玻璃瓶，几乎见底，软木塞放在旁边。标签是手写的，字被描过两遍。",
   take:{id:"bottle",label:"◍ TINCTURE"}},
  {id:"stove",x:17,y:36,w:8,h:13,name:"THE PARAFFIN STOVE",
   en:"Out. The wick has been trimmed, and the whole shed smells of it.",
   zh:"熄了。灯芯修过，整间房都是它的味道。"},
  {id:"bulb",x:39,y:12,w:7,h:9,name:"THE BULB",
   en:"One bare bulb on a pull cord. It has been on all night.",
   zh:"一只裸灯泡，拉绳开关。亮了一整夜。"},
  {id:"window",x:0,y:10,w:7,h:38,name:"THE WINDOW",
   en:"The sash is up. Rain has come in and made a puddle on the floor, and the sill has a wet handprint on it — yours.",
   zh:"窗扇推上去了。雨灌进来，地上一摊水，窗台上一个湿手印——是你的。",
   enter:"green"}
  ]
 }
};
var C5={
 cup:["THE NIGHT GLASS","R. Penhale's glass. Dispensing slip D-30. Delivered at 23:20 by M. Penhale.","R. Penhale 的夜杯，配药纸批号 D-30。交接单注明 23:20 由 M. Penhale 亲送。"],
 graft:["THE GRAFT","Two plants joined at the root, green wire, blue dye in the moss.","两株在根上接在一起，绿铁丝，苔藓里有蓝染料。"],
 tag:["P. BRASSICA · 2478","A cabbage's accession tag in the orchid's pot.","兰花盆里插着甘蓝的编号牌。"],
 dose:["THE REGISTER","Digitalis drawn three times. Only once entered as 'for the foxglove bed'.","洋地黄取过三次，只有一次写作“用于毛地黄花坛”。"],
 heart:["THE CERTIFICATE","Heart failure, no post-mortem, signed at 23:40 — hours before he was found.","心力衰竭，未做尸检，23:40 签署——比尸体被发现早了几个小时。"],
 bottle:["THE BOTTLE","Digitalis tincture, batch D-30. The bottle fits the empty ring in the cabinet.","洋地黄酊，批号 D-30。瓶底正好对上药柜的空位。"],
 penhale:["M. PENHALE","Her name on the last line of the register, and on the deed behind it.","登记簿最后一行是她的名字，柜子后面的契约上也是。"]
};
var H5=[
 "Start with the only colour in the house. Then read the tag in its pot.",
 "The cabinet in the shed wants four digits. Aylmer's rule is written on the card.",
 "The tag says P. BRASSICA 2478. It is not a cabbage's pot, but the lock does not know that.",
 "The ledger on the bench has something folded inside it.",
 "Take the brown bottle, then put it back where it came from — into the clean ring inside the cabinet.",
 "Check the night glass in the greenhouse and follow the deduction board. Submit at the potting bench."
];
var SU5=[
 {id:"penhale",name:"MRS. PENHALE",desc:"The widow. Her husband's bequest built this glasshouse.",right:true},
 {id:"aylmer",name:"DR. AYLMER",desc:"Curator. She named the new orchid after the dead man.",
  why:"Aylmer faked a flower, not a death. Her initials are on that thermometer chart every hour of the night; she never left the glasshouse."},
 {id:"ilya",name:"ILYA SOKOLOV",desc:"Gardener. He found the graft and threatened to tell the trustees.",
  why:"Ilya sleeps in the bothy with the stove lit. The ash is still warm, his boots are dry, and the path to this shed is under two inches of water."}
];
var ENDING5={
 h2:"THE ORCHID WAS TWO PLANTS",
 en:"For three weeks Mrs Penhale put digitalis in her husband's night glass — drawn from a cabinet whose combination was stamped on a cabbage's tag. The old man's heart stopped at 23:40 and a doctor signed for heart failure without opening him. Her bequest needed a new species, so Aylmer gave her one: two plants wired together and dyed at the root. Everyone looked at the flower. Nobody looked at the medicine.",
 zh:"三个星期里，Penhale 太太把洋地黄滴进丈夫的夜杯——药来自一只柜子，柜子的密码压在一枚甘蓝编号牌上。老人的心脏在 23:40 停下，一位医生没解开他就签了“心力衰竭”。她的遗赠需要一个新物种，于是 Aylmer 给了她一个：两株植物用铁丝绑在一起，根上染了色。所有人都在看那朵花。没有人看那瓶药。",
 evi:{t:"THE REGISTER · LAST LINE",
   en:"11 May — digitalis tincture — 30 ml — for the foxglove bed. 19 May — digitalis tincture — 30 ml — (no entry). 2 June — digitalis tincture — 30 ml — M. PENHALE. Three withdrawals. One flower bed. Thirty days.",
   zh:"5 月 11 日——洋地黄酊——30 毫升——用于毛地黄花坛。5 月 19 日——洋地黄酊——30 毫升——（无记录）。6 月 2 日——洋地黄酊——30 毫升——M. PENHALE。取了三次。一个花坛。三十天。",
   btn:"▶ PLAY HER GARDEN NOTES", voice:"s5-penhale"},
 done:"CASE 05 COMPLETE",
 tail:"Two rooms, six clues, one flower. Five files closed — the cabinet is still open.<br>两间房、六条线索、一朵花。五个案子结了——档案柜还开着。"
};

var R6={
 belfry:{img:IMG("s6-belfry.jpg"),tag:"CASE 06 · THE BELFRY",
  intro:{en:"Stone, dust, and a bell the size of a wardrobe. Somebody has been up here tonight: the dust on the ladder is wiped where a hand went up.",
         zh:"石头、灰，一口衣柜那么大的钟。今晚有人上来过——梯子上有一道被手擦掉的灰。"},
  hs:[
  {id:"bell",img:IMG("z6-bell.jpg"),x:27,y:11,w:19,h:33,name:"THE BELL",
   en:"Bronze, three feet across the lip, and a smear of blood on it with pale wool caught in the blood. Around the waist, cast deep: 1861.",
   zh:"青铜，钟口三尺宽，上面一道血，血里挂着淡色羊毛。钟腰铸着一行深字：1861。",
   clue:"bell"},
  {id:"tower",img:IMG("z6-clock.jpg"),x:4,y:25,w:19,h:54,name:"THE TOWER CLOCK",
   en:"The clock's works. The hands stand at 12:04 and the pinion that drives them is bent sideways. The clock did not run down. It was stopped.",
   zh:"钟楼机芯。指针停在 12:04，带动它的那个小齿轮被横向别弯了。钟不是走停的，是被人停的。",
   clue:"clock"},
  {id:"rope",img:IMG("z6-rope.jpg"),x:35,y:41,w:7,h:55,name:"THE BELL ROPE",
   en:"The rope hangs down the well to the ringing floor. Two feet above the boards the hemp is cut clean through, pressed back together, and waxed over. From the door it looks whole.",
   zh:"钟绳从井里一直垂到下面的敲钟层。离木板两尺的地方，麻绳被干净地剪断，又对回去，涂了一层蜡。站在门口看，它是整的。",
   clue:"rope"},
  {id:"ladder",x:47,y:15,w:15,h:62,name:"THE LADDER",
   en:"Down to the nave — if you want to see where he was before he came up here.",
   zh:"下去到中殿——如果你想看看他上来之前在哪儿。",
   enter:"nave"},
  {id:"chest",img:IMG("z6-chest.jpg"),x:62,y:70,w:38,h:30,name:"THE IRON CHEST",
   en:"Iron-bound oak, locked with four brass dials. The keys are in the verger's pocket, so the dials it is.",
   zh:"包铁橡木箱，四只黄铜拨盘锁着。钥匙在司事口袋里，所以只能拨盘。",
   key:{title:"THE IRON CHEST",sub:"Four dials. The tower keeps its own dates.",len:4,code:"1861",fail:"THE CHEST DOES NOT MOVE",onOk:openChest6}},
  {id:"chalk",x:44,y:78,w:16,h:20,name:"THE CHALK MARKS",
   en:"Chalk on the boards, in a verger's hand: III III II I. Somebody up here has been counting rings.",
   zh:"木板上的粉笔字，司事的手笔：III III II I。有人在这儿数钟声。"},
  {id:"lantern",x:11,y:79,w:11,h:17,name:"THE LANTERN",
   en:"A hurricane lamp, trimmed and lit, set down where a man puts it when he means to stay a while.",
   zh:"一盏防风灯，修过芯、点着，放在一个打算待上一阵的人会放的位置。"}
  ]},
 nave:{img:IMG("s6-nave.jpg"),tag:"CASE 06 · THE NAVE",
  intro:{en:"Pews, a cold pipe organ, and a hymn board nobody has changed since Sunday. The tower arch is behind you, black as a mouth.",
         zh:"长椅、一架冷透的管风琴，还有一块从礼拜天起没人动过的赞美诗板。身后的钟楼拱门黑得像一张嘴。"},
  hs:[
  {id:"arch",x:42,y:3,w:11,h:45,name:"THE TOWER ARCH",
   en:"The tower arch, and the stair behind it going up into the dark.",
   zh:"钟楼拱门，后面是往上的楼梯，通向黑暗。",
   enter:"belfry"},
  {id:"organ",img:IMG("z6-stops.jpg"),x:8,y:49,w:27,h:27,name:"THE ORGAN",
   en:"The console is open and the hymn book is still up. One stop is pulled — CLARINET — and there is a brown thumbprint on the ivory.",
   zh:"琴盖开着，赞美诗集还立在谱架上。有一个音栓是拉出来的——单簧管——象牙面上有一枚褐色指印。",
   clue:"stops"},
  {id:"pipes",x:2,y:2,w:26,h:44,name:"THE ORGAN PIPES",
   en:"Thirty-one speaking pipes, and a sheet of lead missing from the roof above them. You can see the night through the gap.",
   zh:"三十一根音管，头顶的铅皮少了一整片。从缺口能看见夜。"},
  {id:"hymn",img:IMG("z6-hymn.jpg"),x:37.5,y:23,w:6.5,h:21,name:"THE HYMN BOARD",
   en:"Green felt, brass numerals: 372. The third verse is folded over at the corner, and the fold is fresh.",
   zh:"绿绒、黄铜数字：372。第三节的页角被折过，折痕是新的。",
   clue:"hymn"},
  {id:"pews",x:41,y:56,w:58,h:44,name:"THE PEWS",
   en:"Oak pews. The top of one is swept clear, with room to lay out a case.",
   zh:"橡木长椅。有一张的椅面被扫干净了，够摊开一桩案子。",
   act:"board"},
  {id:"candle",x:45,y:45,w:6,h:44,name:"THE CANDLE",
   en:"A candle on a brass stand, burned down to four inches. Lit before evensong, and nobody has put it out.",
   zh:"黄铜烛台上的一支蜡烛，烧到只剩四寸。晚祷前就点上了，一直没人熄。"},
  {id:"east",x:89,y:9,w:11,h:35,name:"THE EAST WINDOW",
   en:"A shepherd, a lamb, and one panel of plain glass where a figure used to be. Somebody has sold the saint.",
   zh:"牧羊人、羊羔，还有一块空着的普通玻璃，原本该有个圣像。有人把圣人卖了。"}
  ]}
};
var C6={
 bell:["1861","Blood on the lip, pale wool in the blood. Cast on the waist: 1861.","钟唇有血，血里挂着淡色羊毛。钟腰铸着：1861。"],
 clock:["STOPPED AT 12:04","Not run down — the pinion is bent. The ringers' book says one ring, at 12:00.","不是走停的——小齿轮被别弯了。敲钟簿上写着：一次，12:00。"],
 rope:["THE MENDED ROPE","Cut through, pressed back, waxed over. Nobody falls onto a rope somebody has mended.","剪断、对回、涂蜡。没有人会从一根被人修过的绳子上掉下来。"],
 stops:["STILL PLAYING AT 11:30","A thumbprint on the Clarinet stop, and the book open at verse three.","单簧管音栓上有指印，诗集翻在第三节。"],
 hymn:["HYMN 372","The board reads 372 — the hymn for the burial of the dead. The third verse is folded.","板上是 372——为死者下葬唱的那首。第三节被折了角。"],
 hale:["HALE'S ACCOUNT","Tower lead, forty feet, in three lots. Signed W. HALE, verger, the third of this month.","钟楼铅皮，四十英尺，分三批。签名 W. HALE，司事，本月三号。"]
};
var H6=[
 "Start at the top. The bell has two things to tell you: how he died, and how old it is.",
 "The chest takes four digits. The bell was cast in a year — the chest was bought the same year.",
 "1861. Open the chest and read who has been selling the tower by the foot.",
 "The rope did not break. Somebody cut it and put it back together.",
 "The clock stopped at 12:04, not 12:00. Go down and look at the organ.",
 "A thumbprint on the stops and a folded verse on the board. He was playing at half past eleven.",
 "Compare the clock with the print in the vestry, then check when the tower key was held. Submit at the nave pews.",
 "One ring in the book. Two rings heard in the village. Only one man is paid to be in this tower."
];
var SU6=[
 {id:"hale",name:"W. HALE",desc:"Verger. Keeps the tower, the keys, and the chest.",right:true},
 {id:"ambrose",name:"RECTOR AMBROSE",desc:"Rector. Signed the register without going up.",
  why:"Ambrose was in the vestry with two churchwardens from eleven until midnight, arguing about a roof he could not afford to mend. That roof is why lead was sold. He is guilty of neglect, not of a rope."},
 {id:"lucy",name:"LUCY VANE",desc:"The organist's daughter. Found him at half past twelve.",
  why:"Lucy Vane sat with the sexton's wife across the green until a quarter past twelve. Four people were in that room, and the snow on the path kept her footprints going the other way."}
];
var ENDING6={
 h2:"THE BELL RANG TWICE",
 en:"Ellis Vane came up at twenty to twelve to oil the clock and found the chest open, the lead stacked by the louvres, and the verger with a bill of sale in his hand. He went off the bell floor at 11:40. Hale cut the rope, pressed the ends back together and waxed the join, then rang the bell himself at midnight — so that a whole village would swear the organist was still alive at twelve. At 12:04 he stopped the clock with the heel of his boot, because a stopped clock is a witness that cannot be cross-examined. The second ring was the only honest sound in that tower, and it was a lie.",
 zh:"十一点四十，Ellis Vane 上来给钟上油，看见箱子开着、铅皮码在百叶窗边、司事手里捏着一张卖据。他从钟楼层上掉了下去。Hale 剪断钟绳，把断口对回去、涂上蜡，然后在午夜自己敲了钟——让整个村子都能作证：十二点，风琴师还活着。12:04，他用靴跟把钟停住，因为一只停住的钟，是不会被追问的证人。第二下钟声是那座钟楼里唯一诚实的声音，而它是一句谎话。",
 evi:{t:"HALE'S ACCOUNT · THE THIRD",
   en:"Tower lead, forty feet, in three lots, at fourpence the foot. Received the sum. W. HALE, verger. Entered the night the rain came through the roof above the organ.",
   zh:"钟楼铅皮，四十英尺，分三批，每尺四便士。款已收。W. HALE，司事。入账那晚，雨水正从风琴上方的屋顶灌进来。",
   btn:"▶ PLAY THE VERGER", voice:"s6-hale"},
 done:"CASE 06 COMPLETE",
 tail:"Two rooms, six clues, two rings. Six files closed — the shelf is empty now.<br>两间房、六条线索、两下钟声。六个案子结了——架子空了。"
};

/* ============ enrichment: extra beats, red herrings, addenda ============ */
(function(){
 function push(room,o){room.hs.push(o)}

 /* CASE 01 — the night desk killed the story */
 push(ROOMS.studio,{id:"floorpaper",x:33,y:53,w:9,h:11,name:"THE PAPERS ON THE FLOOR",
  en:"Three copies of a script, crumpled and dropped where somebody stood. The same paragraph is struck through in red on every one: the water plant, the money, the name of the man who signed for it. In the margin, in the same red ink: KILL IT — W.Z., NIGHT DESK.",
  zh:"三份稿子，揉皱了扔在有人站过的地方。每一份都有同一段被红笔整段划掉：水厂、那笔钱、签字那个人。页边同一种红字：毙掉——W.Z.，夜班编辑。",
  clue:"story"});
 push(ROOMS.rack,{id:"cards",x:39,y:22,w:9,h:16,name:"THE SHIFT CARDS",
  en:"A rack of clock cards. WEI's card is punched out at 00:12 — four hours before the shift ended. Pinned under it, in Wei's own hand, on the back of a programme sheet: SHE SAID IT WAS ROLLING. I SAID FINE. I WENT HOME.",
  zh:"一排打卡卡。WEI 的卡 00:12 就打出去了——比交班早四个小时。卡下钉着一张节目单背面，他自己的字：她说录上了。我说好。我回家了。",
  clue:"wei"});
 CLUES.story=["THE KILLED STORY","A water-plant script spiked in red ink: KILL IT — W.Z., NIGHT DESK.","水厂稿被红笔毙掉：毙掉——W.Z.，夜班编辑。"];
 CLUES.wei=["WEI'S CARD","Punched out at 00:12. His own note: I went home.","00:12 打卡下班，他自己写着：我回家了。"];

 /* CASE 02 — whose tools, whose key */
 push(R2.booth,{id:"visitors",x:9,y:70,w:12,h:14,name:"THE VISITOR'S BOOK",
  en:"A clipboard on a hook by the door. This month, three signatures: Alan Wu, the cleaner, and you. Turn back to 2011 and the last name is W. MA, on the day he retired — the page after it is blank all the way to the binding.",
  zh:"门边挂钩上一块夹板。这一个月只有三个签名：Alan Wu、清洁工、你。往前翻到 2011 年，最后一个名字是 W. MA，写在退休那天——后面整页空白，一直空到装订线。",
  clue:"ma2"});
 push(R2.switcher,{id:"toolroll",x:20,y:72,w:13,h:12,name:"THE TOOL ROLL",
  en:"A canvas tool roll on the floor, opened flat: soldering iron, snipe-nose pliers, a reel of black tape. The iron handle is carved MA · 1974, and the tip is still warm. It looks like the answer. It is only the tools.",
  zh:"地上一个帆布工具卷摊开着：烙铁、尖嘴钳、一卷黑胶带。烙铁柄刻着 MA · 1974，烙头还是温的。看上去像答案，其实只是工具。",
  clue:"tools"});
 C2.tools=["MA'S TOOLS","Carved 1974, still warm. The tools were here; the man was not.","刻着 1974，还是温的。工具在这儿，人不在。"];
 C2.ma2=["MA'S LAST SIGNATURE","2011, and nothing after it. The key never came back.","2011 年最后一次签名，之后一片空白。钥匙一直没还。"];

 /* CASE 03 — the sitting was booked by the man who died */
 push(R3.shop,{id:"booking",x:14,y:52,w:9,h:18,name:"THE APPOINTMENT BOOK",
  en:"The day book, open at 4 November 1963. 04:10 — HALLORAN, D. — PLATE ONLY — PAID. He booked the hour himself, three weeks ahead, and paid in advance for a plate nobody was meant to see.",
  zh:"预约簿翻在 1963 年 11 月 4 日。04:10——HALLORAN, D.——只拍底片——已付。他自己订的这个钟点，提前三周，为一张没人该看见的底片付了钱。",
  clue:"booking"});
 push(R3.dark,{id:"scraptable",x:88,y:78,w:11,h:20,name:"THE SCRAP TABLE",
  en:"A table of spoiled paper kept for scrap. On the back of the top sheet, stamped in violet: COUNTY HOSPITAL — ADMITTED 4 NOV 1963, 21:40 — M. HALLORAN — NEXT OF KIN: D. HALLORAN. She was in a ward that night, four miles from any doorway.",
  zh:"一张堆废相纸的台子。最上面那张背面盖着紫章：县医院——1963 年 11 月 4 日 21:40 入院——M. HALLORAN——亲属：D. HALLORAN。那晚她在病房里，离任何一道门都有四英里。",
  clue:"mira"});
 C3.booking=["THE 04:10 SITTING","Dan booked 04:10 himself, three weeks early, plate only, paid.","丹自己订的 04:10，提前三周，只拍底片，已付。"];
 C3.mira=["THE HOSPITAL NOTE","M. Halloran, admitted at the county hospital at 21:40 that night and kept in overnight. She did not leave the ward until first light.","M. Halloran，火灾当晚 21:40 住进县医院，留院过夜。天刚亮才离开那间病房。"];

 /* CASE 04 — the doctor never left carriage three */
 push(R4.comp,{id:"docbag",x:33,y:58,w:14,h:22,name:"THE DOCTOR'S BAG",
  en:"Under the bunk: a doctor's bag, D.H. stamped in the leather, a brass plate on the clasp: DR. E. HESS — CARRIAGE THREE. A syringe case still sealed, and a folded berth ticket for carriage three, lower.",
  zh:"铺底下有一只出诊包，皮面压着 D.H.，锁扣上黄铜牌：DR. E. HESS——三号车厢。注射盒还没拆封，还有一张折着的三号车厢下铺票。",
  clue:"hess"});
 push(R4.service,{id:"berthboard",x:8,y:52,w:12,h:18,name:"THE BERTH BOARD",
  en:"A board by the door: berths by carriage, punched as each passenger is checked. Carriage three, lower, E. HESS — punched at every stop of the night, by the guard's own punch. A man checked at every stop is not in this van cutting a seal.",
  zh:"门口一块牌子：按车厢列铺位，查票时打孔。三号车厢下铺 E. HESS——整夜每一站都打了孔，是列车长自己的打孔钳。每一站都被查到的人，不会在这节车里割铅封。",
  clue:"seats"});
 C4.hess=["THE DOCTOR'S BAG","Hess's kit and his ticket: carriage three, a car away.","Hess 的包和票：三号车厢，隔了一节。"];
 C4.seats=["THE BERTH BOARD","Hess punched at every stop. Somebody else was in this van.","Hess 每站都被打孔。在这节车里的是别人。"];

 /* CASE 05 — two people in the garden, neither of them the hand */
 push(R5.green,{id:"slate",x:0,y:34,w:13,h:18,name:"THE SLATE",
  en:"A slate on the glass wall, chalked hourly: 21:00 18.2 — 22:00 17.9 — 23:00 17.4 — 00:00 16.8, and on to dawn. Every hour in Aylmer's small hand, without one gap. A woman writing on a wall every hour did not go into that shed.",
  zh:"玻璃墙上挂着一块石板，每小时一记：21:00 18.2——22:00 17.9——23:00 17.4——00:00 16.8，一直到天亮。每一笔都是 Aylmer 的小字，中间没有断过一次。每小时都在墙上写字的人，没进过那间育苗房。",
  clue:"aylmer"});
 push(R5.shed,{id:"boots",x:25,y:62,w:12,h:14,name:"THE BOOTS BY THE BUCKET",
  en:"Rubber boots caked with mud, standing by the bucket. The mud is two days old and cracked open, and there is newspaper folded into the left toe: the gardening page, dated last week. Whatever walked in tonight was not wearing these.",
  zh:"胶靴立在桶边，裹着泥。泥是两天前的，已经裂开，左脚靴筒里塞着报纸：园艺版，上周的日期。今晚进来的那个，没穿这双。",
  clue:"ilya"});
 C5.aylmer=["THE HOUR BY HOUR","Aylmer's hand on the slate, every hour, no gap till dawn.","Aylmer 的字在石板上，每小时一笔，到天亮没断。"];
 C5.ilya=["THE BOOTS","Mud two days old, newspaper from last week. Not tonight's walk.","泥是两天前的，报纸是上周的。不是今晚走的路。"];

 /* CASE 06 — four witnesses each, and one man alone */
 push(R6.nave,{id:"minutes",x:55,y:44,w:12,h:12,name:"THE VESTRY MINUTES",
  en:"The vestry minute book, open at last night: 23:00–24:00 — present, Ambrose and two churchwardens — the roof, the lead, the money that is not there for either. Four signatures, and the ink is still black.",
  zh:"堂区会议记录翻在昨夜：23:00–24:00——出席：Ambrose 与两位执事——屋顶、铅皮、一笔两样都修不起的钱。四个签名，墨还是黑的。",
  clue:"ambrose"});
 push(R6.belfry,{id:"glove",x:22,y:70,w:12,h:14,name:"THE GLOVE ON THE STAIR",
  en:"One woman's glove on the stair, and a statement pinned to the handrail: 'Lucy Vane sat with me on the green until a quarter past twelve.' A glove can be dropped by anybody. A statement has four witnesses and a date.",
  zh:"楼梯上一只女式手套；扶手上钉着一份证词：“Lucy Vane 在格林陪我坐到十二点一刻。”手套谁都能掉，证词有四个人和一个日期。",
  clue:"lucy"});
 C6.ambrose=["THE VESTRY MINUTES","Ambrose and two wardens, 23:00 to midnight, arguing about lead.","Ambrose 和两位执事，23 点到午夜，在争铅皮。"];
 C6.lucy=["THE GLOVE AND THE STATEMENT","One glove on the stair; four people put Lucy on the green till 12:15.","楼梯上一只手套；四个人证明 Lucy 在格林坐到 12:15。"];

 /* addenda — unlocked only when the extra beats are all found */
 ENDING1.add={req:["story","wei"],t:"ADDENDUM · THE NIGHT DESK",
  en:"The spike note is in the night editor's hand and it came down a phone line from a flat across town: W.Z. never set foot in the building that night. Wei's card is punched for 00:12, after one question about whether it was rolling. That leaves one person still inside at 00:47 who signed out at 00:46 and did not leave.",
  zh:"毙稿单是夜班编辑的字，从城那头一间公寓的电话线上下来的：W.Z. 那晚根本没进这栋楼。Wei 的卡 00:12 就打出去了，走之前只问了一句“录上了吗”。那么 00:47 还在楼里的，只剩那个 00:46 签了退、却没走的人。"};
 ENDING2.add={req:["tools","ma2"],t:"ADDENDUM · WHOSE KEY",
  en:"Ma's tools were in that room because Ma never took them home: he retired in 2011 and left the roll where it hung. The hand that used them had a key to the switch room and a reason to keep line four warm. Ma had neither — his last signature in the visitor's book is on the day he handed the keys back.",
  zh:"Ma 的工具留在那间房，是因为他根本没带回家：2011 年退休，工具卷就挂在原处。用它们的人有一把总机房的钥匙，也有让 4 号线继续热的理由。Ma 两样都没有——访客簿上他最后一个签名，就是他还钥匙那天。"};
 ENDING3.add={req:["booking","mira"],t:"ADDENDUM · WHO BOOKED THE HOUR",
  en:"Dan Halloran booked 04:10 for himself, three weeks ahead, plate only, paid in advance — not to photograph a customer, but to photograph what he already knew would be carried out of that door. A man who pays in advance for a plate nobody is meant to see expects to be stopped. He was, ten feet from a door he could not open. His sister was in a ward four miles away, with a card to prove it.",
  zh:"Dan Halloran 给自己订了 04:10，提前三周，只拍底片，预付——不是给客人拍，是拍他早知道会被人搬出那道门的东西。为一个没人该看见的底片预先付钱的人，是料到自己会被拦的。他确实被拦了，离一扇打不开的门十英尺。他妹妹那晚在四英里外的病房里，有一张入院卡作证。"};
 ENDING4.add={req:["hess","seats"],t:"ADDENDUM · CARRIAGE THREE",
  en:"Hess's bag never left carriage three, and the guard punched his berth at every stop of the night. The man who stepped down from this van at Falken came out of a carriage nobody was checking, with a seal that no longer matched its manifest, and a witness he had been ordered to keep away from a hearing.",
  zh:"Hess 的包没离开过三号车厢，列车长整夜每一站都在他的铺位打孔。在 Falken 下车的那个，是从一节没人查的车厢走出来的，手里拿着和清单对不上的铅封，还有一个被命令“不能到达听证会”的证人。"};
 ENDING5.add={req:["aylmer","ilya"],t:"ADDENDUM · TWO IN THE GARDEN",
  en:"Aylmer wrote a number on that wall every hour of the night, and Ilya's boots were two days dirty with last week's newspaper in the toe. Two people were in this garden and neither of them went near the cabinet. The third one lived here, kept the only key, and stood to gain four hundred thousand pounds on proof of a flower that does not exist.",
  zh:"Aylmer 整夜每小时在墙上写一个数，Ilya 的靴子是两天前的泥、靴筒里塞着上周的报纸。花园里那两个人，谁都没靠近那只柜子。第三个人住在这儿，拿着唯一的钥匙，只要证明一朵不存在的花，就能拿到四十万镑。"};
 ENDING6.add={req:["ambrose","lucy"],t:"ADDENDUM · WHO WAS ALONE",
  en:"Four people put Ambrose in the vestry until midnight and four more put Lucy on the green until a quarter past. The only man in this parish unaccounted for is the one paid to be in this tower, who held the only key to the chest where the lead receipts were kept — and who could stop a clock with the heel of his boot without leaving a mark.",
  zh:"四个人能证明 Ambrose 到午夜都在圣器室，另外四个人能证明 Lucy 在格林坐到十二点一刻。这个堂区里唯一没有不在场证明的，是那个领薪水守钟楼的人：只有他有铁箱钥匙，铅皮收据就锁在里面；也只有他，能用靴跟把一只钟停住而不留痕迹。"};
})();

/* ============ the fourth space in every file — and the proof ============ */
(function(){
  function push(room, o){ room.hs.push(o); }

  /* ---- 01 · the corridor outside studio one ---- */
  ROOMS.corridor={tag:"CASE 01 · THE CORRIDOR", img:IMG("c1-corridor.jpg"),
   intro:{en:"The keypad opens from the inside, and the door relocks behind you. This is the third floor at ten to one: one tube still burning, one bucket of black water, and a card reader that remembers every hand that came through.",
          zh:"键盘从里面能开，门在你身后又锁上了。这是十二点五十的三楼：一根灯管还亮着，一桶黑水，还有一个记得每只手进出的读卡器。"},
   hs:[
    {id:"access",x:16.5,y:14,w:3.5,h:8,name:"THE CARD READER",
     en:"A green light, and a log on the panel: 00:47:02 · STUDIO 1 · LOCKED · CARD 1194. The next staff pass reads at 00:52.",
     zh:"绿灯，面板上一条记录：00:47:02 · 一号播音间 · 已锁 · 卡号 1194。下一次刷卡记录是 00:52。",clue:"cardlog"},
    {id:"clock",x:34.5,y:22,w:6,h:14,name:"THE PUNCH CLOCK",
     en:"The paper disc turns. The last line out is 00:46 — 1194, S. LI. Nothing was punched back in after it. She clocked off and went the wrong way down the corridor.",
     zh:"纸盘还在转。最后一条是 00:46 出去——1194，S. LI。之后没有一条“进入”。她签退之后，往走廊的错误那头走了。",clue:"roster"},
    {id:"notice",x:40.5,y:11,w:8.5,h:33,name:"THE DUTY BOARD",
     en:"November roster, three pins deep in old tape. Midnight to one: W. WEI, night engineer. Under it, S. LI, off at 00:46 — the ink is older than the page it is written on.",
     zh:"十一月排班表，三层旧胶带钉着。午夜到一点：W. WEI，夜班工程师。下面一行，S. LI 00:46 下班——那墨比这张纸还旧。"},
    {id:"fardoor",x:46.5,y:44,w:7,h:30,name:"THE SERVICE DOOR",
     en:"Steel, propped open with a wedge of paper. Behind it: racks, dust, and the hum of the building's whole telephone system.",
     zh:"钢门，被一叠纸垫着半开。门后：机架、灰尘，和整栋楼电话系统的嗡响。",enter:"rack"},
    {id:"bucket",x:73.9,y:53,w:5.5,h:17,name:"THE MOP BUCKET",
     en:"Water black as ink, a rag floating. Somebody cleaned this corridor tonight and left the bucket where it stood.",
     zh:"水黑得像墨，一块抹布浮着。今晚有人拖过这条走廊，桶就留在这儿。"},
    {id:"puddle",x:64,y:68,w:10,h:10,name:"THE WET FLOOR",
     en:"One set of prints out of a puddle, pointing away from studio one, and a second set of dry scuffs where someone changed their mind and went back.",
     zh:"一串鞋印从水洼里出来，朝向离开一号间的方向；还有一串干的擦痕，是有人改主意折回去的地方。"},
    {id:"tube",x:60,y:17,w:13,h:5,name:"THE FLUORESCENT",
     en:"Flickering at the frequency of a bad ballast. It has been doing that since before midnight, and nobody has come up to change it.",
     zh:"按坏镇流器的频率闪。午夜前就这样闪，没人上来换。"}
   ]};

  /* ---- 02 · the roof above the exchange ---- */
  R2.roof={tag:"CASE 02 · THE ROOF", img:IMG("c2-roof.jpg"),
   intro:{en:"Rain, gravel, and a cast-iron head where every cable in this building meets the sky. If a dead line came back to life from outside, the proof of it is up here, in the wet.",
          zh:"雨、碎石，和一个铸铁电缆头——这栋楼所有的线在这里与天相接。如果一条死线是从外面复活的，证据就在这儿，在雨里。"},
   hs:[
    {id:"head",x:15,y:10,w:28,h:65,name:"THE CABLE HEAD",
     en:"Line four's outside pair. Cut at the factory in 2004 and never re-made: the copper is green to the core, the insulation split. Nothing has been pushed through this pair since the day they cut it.",
     zh:"4 号线对外的那一对。2004 年厂家剪断，再没接过：铜芯绿到骨头里，绝缘裂开。从那一天起，这一对线上没走过任何东西。",clue:"deadpair"},
    {id:"ubox",x:30.7,y:57,w:7.9,h:13,name:"THE JUNCTION BOX",
     en:"Cover hanging open, and a hand's width of dust inside, unbroken. A box nobody has opened in years, on a roof nobody has climbed in years.",
     zh:"盒盖挂开着，里面一层灰，完整没被碰过。一只几年没开过的盒子，在一个几年没人上来的屋顶上。",clue:"roofdust"},
    {id:"ladder",x:38.9,y:34,w:5.4,h:41,name:"THE LADDER",
     en:"Rusted rungs, wet through. No prints, no shine, no torn gloves. Whatever came up tonight came by the stair, not by this.",
     zh:"锈梯级，全湿。没有指纹，没有反光，没有撕破的手套。今晚上来的人走的是楼梯，不是这个。"},
    {id:"stair",x:85,y:60,w:15,h:20,name:"THE STAIR HEAD",
     en:"A door bolted into the parapet, held on a latch that has been lifted recently. Warm air off the exchange, and the smell of hot dust.",
     zh:"一扇嵌在护墙上的门，门闩最近被抬过。交换机房的热气上来，带着烤热灰尘的味道。",enter:"switcher"},
    {id:"lamp",x:64.3,y:35,w:7.1,h:20,name:"THE STREET LIGHT",
     en:"One sodium lamp two streets over, throwing orange into the rain. Its glow ends exactly where the cables start.",
     zh:"两条街外一盏钠灯，把橙色投进雨里。它的光正好停在电缆开始的地方。"},
    {id:"gravel",x:67.9,y:74,w:10.7,h:9.7,name:"THE GRAVEL",
     en:"Standing water, and no disturbance in it. Nobody walked across this roof tonight, in either direction.",
     zh:"积水，水面没被搅过。今晚没人走过这个屋顶，哪个方向都没有。"},
    {id:"parapet",x:0,y:48,w:6.4,h:7.5,name:"THE PARAPET",
     en:"Low wall, moss on the coping. Somebody has scratched a date into the lead flashing: 2004, the year the switch room was sealed.",
     zh:"矮墙，压顶上长着苔。有人在铅皮上刻了个年份：2004，总机房被封的那一年。"}
   ]};

  /* ---- 03 · the alley behind the shop ---- */
  R3.alley={tag:"CASE 03 · THE ALLEY", img:IMG("c3-alley.jpg"),
   intro:{en:"The street end of the building at four in the morning: a rear door with a new hasp, two bins, a night bus that will not come for another hour, and water everywhere, holding everything that happened here.",
          zh:"凌晨四点，楼的后街那头：一扇后门，装了新的搭扣；两个垃圾桶；一班还要一小时才来的夜车；到处都是水，把这里发生过的事都托住了。"},
   hs:[
    {id:"rdoor",x:22.9,y:17,w:11.4,h:41,name:"THE REAR DOOR",
     en:"Steel, painted over so many times the number is a bump. It opens from the inside only. You came out of it; it will not open again without the key that is not on this street.",
     zh:"钢门，漆刷了太多遍，号码只剩一道凸起。只能从里面开。你刚从这扇门出来；没有钥匙，它不会再开。",enter:"dark"},
    {id:"hasp",x:28.2,y:35,w:2,h:6.9,name:"THE HASP",
     en:"Screwed on from the outside two weeks ago: the screws are bright, the wood around them still pale. Somebody has been locking this door against the people inside it.",
     zh:"两周前从外面装上去的：螺丝是亮的，周围的木头还白。有人一直把这扇门锁上，锁的是里面的人。",clue:"hasp"},
    {id:"bins",x:36.1,y:40,w:10.7,h:18,name:"THE BINS",
     en:"Lids up, empty. A dark-room's rubbish does not look like this when it is working — no paper, no gloves, no chemistry bottles.",
     zh:"盖子掀着，空的。一间还在运转的暗房不会扔出这样的垃圾——没有纸，没有手套，没有药水瓶。"},
    {id:"crates",x:16.8,y:43,w:23.6,h:27,name:"THE CRATES",
     en:"Pallets stacked against the wall, and behind them six cigarette ends of the same brand, all smoked tonight, every one down to the filter. A man stood here long enough to lose his nerve and get it back twice.",
     zh:"托盘堆在墙边，后面六个同一牌子的烟头，全是今晚抽的，每一根都抽到滤嘴。有人在这儿站了很久，两次失去胆量，又两次找回来。",clue:"butts"},
    {id:"stop",x:54.6,y:31,w:3.3,h:13,name:"THE NIGHT BUS STOP",
     en:"Lit, empty, and a timetable that stops running at 00:30. Whoever came tonight did not come by bus.",
     zh:"亮着，空着，时刻表到 00:30 就收班。今晚来的人不是坐公交来的。"},
    {id:"puddle",x:23.6,y:85,w:16.4,h:12,name:"THE PUDDLE",
     en:"Two thin wheel tracks through the water, one way, going out. A case with a bad wheel, carried by somebody in a hurry, at an hour when no shops open.",
     zh:"两道细轮印穿过水面，单向，向外的。一只轮子坏了的箱子，被一个赶时间的人在没人开店的钟点拖过。",clue:"wheeltracks"},
    {id:"grate",x:60.4,y:51,w:3.9,h:8.6,name:"THE GRATE",
     en:"Steam off a bakery two doors down, warm and sweet. The only warm thing in this alley, and it has been running all night.",
     zh:"两个门洞外的面包房冒上来的蒸汽，暖的，甜的。这条巷子里唯一暖和的东西，整夜都在冒。"}
   ]};

  /* ---- 04 · the locomotive cab ---- */
  R4.cab={tag:"CASE 04 · THE CAB", img:IMG("c4-cab.jpg"),
   intro:{en:"Forward of the sleeping car, past the service car: the driver's cab, still warm, still lit, and empty. Two rails run out of the windscreen into nothing. Between stations, the timetable is a rumour.",
          zh:"卧铺车往前，穿过服务车：驾驶室，还暖着，还亮着，空的。两条轨从挡风玻璃里伸进虚无。在站与站之间，时刻表只是传闻。"},
   hs:[
    {id:"swin",x:2.1,y:12,w:27.9,h:50,name:"THE SIDE WINDOW",
     en:"Rain running down the outside. Through it, a farm light four miles off, and no signal post between here and it.",
     zh:"雨在外侧流。透过雨，四英里外一盏农舍灯；从这里到那儿，一根信号杆也没有。"},
    {id:"screen",x:46.8,y:12,w:26.1,h:30,name:"THE WINDSCREEN",
     en:"Two rails, straight, going into the dark with no points and no platform. You are standing between stations, in a place the timetable does not admit exists.",
     zh:"两条轨，笔直，伸进黑暗里，没有岔道，没有站台。你站在两站之间，一个时刻表不承认存在的地方。"},
    {id:"brake",x:35.7,y:38,w:4.3,h:55,name:"THE BRAKE LEVER",
     en:"Hard down, and the brass is still warm from a hand. Somebody held this tonight, and held it long enough to leave the polish of a palm on it.",
     zh:"压到底，黄铜上还留着手的温度。今晚有人握过它，握得久到把掌心磨出的光留在上面。"},
    {id:"tacho",x:73.2,y:38,w:7.2,h:9,name:"THE GAUGE PANEL",
     en:"Behind the dials, the tachograph disc: brake applied 02:14, released 02:18. Four minutes standing still, in ink, in a machine that cannot be talked out of it.",
     zh:"表盘后面是行车记录纸：02:14 制动，02:18 松开。静止四分钟，落在墨里，落在一台没法被说服的机器里。",clue:"tacho"},
    {id:"speedo",x:51.4,y:48,w:7.9,h:7.5,name:"THE SPEEDOMETER",
     en:"The needle is at zero, and it has been at zero long enough for the glass to fog around it.",
     zh:"指针在零，停得够久，玻璃在它周围起了雾。"},
    {id:"pedal",x:44.3,y:74,w:4.3,h:7.5,name:"THE DEAD-MAN PEDAL",
     en:"A wooden wedge jammed under it, cut to size. With the pedal held down, the engine will not trip the alarm when the cab is empty. Somebody planned to leave this seat.",
     zh:"踏板下楔着一块木头，尺寸是裁好的。踏板被压住，驾驶室空了引擎也不会报警。有人计划好要离开这个座位。",clue:"wedge"},
    {id:"ledge",x:39.6,y:38,w:9.7,h:12,name:"THE LEDGE",
     en:"A thermos, still half full and still warm, and a folded coat with a conductor's stripe. He was here recently, and he did not take his coat when he left.",
     zh:"一只保温瓶，还剩半瓶，还温；一件折起的制服外套，带列车员条纹。他最近还在这儿，走的时候没带外套。"},
    {id:"cabdoor",x:0,y:85,w:10,h:15,name:"THE CAB DOOR",
     en:"Unlatched. Three carriages back, a mail van is sealed with the wrong tag.",
     zh:"没上闩。往后三节车厢，一节邮包车用错了铅封。",enter:"service"}
   ]};

  /* ---- 05 · the boiler house ---- */
  R5.boiler={tag:"CASE 05 · THE BOILER HOUSE", img:IMG("c5-boiler.jpg"),
   intro:{en:"Brick, soot, and an iron boiler breathing heat into pipes that run under the glasshouse beds. The furnace is still bright. Nobody has stoked it since eleven.",
          zh:"砖、煤灰，一具铁锅炉把热送进玻璃花床底下的管道。炉膛还亮着。十一点以后没人添过煤。"},
   hs:[
    {id:"furnace",x:46.8,y:50,w:12.1,h:15,name:"THE FURNACE",
     en:"Coal, still alight, banked high the way a man does it before bed. This fire was set to run until morning, so that a warm house would have an alibi.",
     zh:"煤还着着，堆得高高的，是男人睡前才这么压火。这炉火被安排烧到早上——让一间暖屋子有不在场证明。"},
    {id:"fdoor",x:32.1,y:48,w:11.5,h:18,name:"THE FURNACE DOOR",
     en:"Cast iron, hinged, hot to a hand's width. It was opened tonight with a tool, not with fingers: there is a fresh gouge where the hook was used.",
     zh:"铸铁门，铰接，一个手掌宽的地方都是烫的。今晚是用工具开的，不是用手：钩子使过的地方有一道新痕。"},
    {id:"boiler",x:44.3,y:22,w:40,h:44,name:"THE BOILER",
     en:"Forty feet of riveted iron, ticking as it cools and heats in the same minute. The gauge sits a little higher than the red line and has been left there.",
     zh:"四十英尺铆接铁壳，同一分钟里既在冷却又在加热，嗒嗒作响。表针比红线高一点，就那样被留在那里。"},
    {id:"gauge",x:50,y:13,w:2.9,h:7,name:"THE PRESSURE GAUGE",
     en:"A red line, a needle past it, and a pencilled tick on the glass: 23:00. Someone wrote the time down and then ran the house hotter than the tick.",
     zh:"一道红线，指针过了线，玻璃上有个铅笔刻度：23:00。有人把时间记下，然后把整间屋子烧得比那刻度更热。"},
    {id:"valve",x:70.4,y:21,w:2.5,h:5,name:"THE VALVE WHEEL",
     en:"Half a turn open. Warm water in the pipes under the orchid bench, all night, in a house that is supposed to be cold by eleven.",
     zh:"开了半圈。兰花花床下的管子里整夜是温水，而按规矩十一点这间屋子就该冷了。"},
    {id:"coal",x:7.1,y:68,w:31.8,h:19,name:"THE COAL SCUTTLE",
     en:"Shovel in the coal, glove on the shovel. The scuttle is half empty, and the floor between it and the furnace is swept clean — the only swept floor in this building.",
     zh:"煤里插着铲子，铲上搭着手套。煤斗空了一半，它和炉门之间的地被扫得干干净净——这栋楼里唯一被扫过的地。"},
    {id:"ash",x:43,y:66,w:12,h:12,name:"THE ASH PAN",
     en:"Riddled out and still warm. In the ash, a corner of a seed packet that did not burn: DIGITALIS, inked in a nursery hand.",
     zh:"掏过，还温。灰里有一角没烧掉的种子袋：DIGITALIS（洋地黄），苗圃的笔迹。",clue:"ash"},
    {id:"hook",x:4.3,y:0,w:11.1,h:38.6,name:"THE HOOK",
     en:"A woman's rubber glove hanging from a nail, still damp inside. The furnace was opened tonight by a hand that did not want to be seen doing it.",
     zh:"一只女人的橡胶手套挂在钉子上，里面还是湿的。今晚开炉门的那只手，不想被看见。",clue:"stoke"},
    {id:"gdoor",x:0,y:80,w:10,h:20,name:"THE GREENHOUSE DOOR",
     en:"Back through the coal dark, into the warm wet smell of the glasshouse.",
     zh:"穿过煤黑，回到温室那种温暖潮湿的气味里。",enter:"green"}
   ]};

  /* ---- 06 · the vestry ---- */
  R6.vestry={tag:"CASE 06 · THE VESTRY", img:IMG("c6-vestry.jpg"),
   intro:{en:"A stone room off the nave: keys on hooks, registers on the table, a candle down to its last inch, and a printing frame with the December sheet still locked up in it. Everything a parish writes down before it happens.",
          zh:"中殿旁一间石屋：钥匙挂在钩上，登记簿摊在桌上，蜡烛只剩最后一寸，印版框里还锁着十二月那版。教区把还没发生的事都先写下来了。"},
   hs:[
    {id:"vdoor",x:8.6,y:6,w:19.3,h:71,name:"THE VESTRY DOOR",
     en:"Oak, arched, never locked. It opens onto the nave and the cold of it.",
     zh:"橡木拱门，从来不锁。开出去就是中殿和那里的冷。",enter:"nave"},
    {id:"keys",x:37.1,y:9,w:20,h:26,name:"THE KEY BOARD",
     en:"Twelve hooks, twelve labels, one gap in the middle. The tower key: out 22:50, W. HALE; back 00:10, W. HALE. One hand held the only key to the only stair for the whole of that night.",
     zh:"十二个钩，十二个标签，中间空了一个。钟楼钥匙：22:50 借出，W. HALE；00:10 归还，W. HALE。整夜唯一一把能上那道楼梯的钥匙，只在一只手里。",clue:"keyreg"},
    {id:"candle",x:53.2,y:38,w:2.5,h:12,name:"THE CANDLE",
     en:"Brass stick, wax down to an inch, and a wick trimmed twice. Somebody has been sitting in this room a long time with nothing to do but listen for a bell.",
     zh:"黄铜烛台，蜡只剩一寸，灯芯剪过两次。有人在这间屋子里坐了很久，除了等钟声没别的事。"},
    {id:"cassock",x:64.3,y:14,w:9.6,h:53,name:"THE CASSOCK",
     en:"Hung on a peg, still creased at the elbows, dry. Whoever wore it last did not go out into the rain in it.",
     zh:"挂在钉上，肘部还有折痕，是干的。最后穿它的人没有穿着它进雨里。"},
    {id:"register",x:35.7,y:50,w:26.4,h:9.7,name:"THE PARISH REGISTER",
     en:"The burial entry is written in two inks: the name at 11:20, the hour left blank. The hour was filled in later, by a different hand, from a different account.",
     zh:"葬仪记录用了两种墨：名字写于 11:20，时辰空着。时辰是后来补的，另一只手，依据另一份说法。"},
    {id:"frame",x:49.3,y:64,w:31.4,h:32,name:"THE PRINTING FRAME",
     en:"The December magazine, still locked up in the forme. Page four, third column, set at 23:20: 'the bell rang twice at midnight'. Set before it rang.",
     zh:"十二月堂刊，还锁在版里。第四页第三栏，23:20 排好：“午夜钟响两次”。在钟响之前就排好了。",clue:"typeset"},
    {id:"shelf",x:77.1,y:43,w:22.9,h:32,name:"THE HYMN BOOKS",
     en:"Thirty copies, all stamped by the same hand, all missing the same page: 372. The page the organist had open when he went up.",
     zh:"三十本，同一个人的印章，都缺同一页：372。风琴师上楼时翻开着的那一页。"},
    {id:"win",x:82.1,y:0,w:17.9,h:27.9,name:"THE WINDOW",
     en:"Frost on the inside of the glass. Outside, the green, and the path to the tower with one set of prints going up it and none coming down.",
     zh:"玻璃内侧结了霜。外面是草地，通往钟楼的小路上只有一串向上的脚印，没有下来的。"}
   ]};

  /* ---- anchors into the new rooms ---- */
  push(ROOMS.rack,{id:"svcdoor",x:0,y:0,w:11,h:13,name:"THE SERVICE DOOR",
    en:"A low door cut into the rack room wall, painted the same green as everything else. It opens onto the third-floor corridor.",
    zh:"机房门墙上开的一道矮门，漆得和别处一样的绿。开出去就是三楼走廊。",enter:"corridor"});
  push(R2.switcher,{id:"cablestair",x:45,y:62,w:18,h:34,name:"THE CABLE STAIR",
    en:"A narrow stair up between the frames, wet at the top step. It goes to the roof head, where the cables meet the weather.",
    zh:"机架之间一道窄楼梯，最上一级是湿的。通往屋顶电缆头——线缆和天气相接的地方。",enter:"roof"});
  push(R4.service,{id:"cablink",x:86,y:2,w:12,h:24,name:"THE CAB DOOR",
    en:"Forward, through the tender dark, the driver's cab. The door is unlatched and warm air comes through it.",
    zh:"向前，穿过煤水车的黑，是驾驶室。门没上闩，热气从里面出来。",enter:"cab"});
  push(R5.green,{id:"boilerdoor",x:78,y:60,w:22,h:38,name:"THE BOILER HOUSE",
    en:"A brick lean-to at the end of the house, joined to it by one iron pipe. The door is hot to the back of a hand.",
    zh:"温室尽头一间砖砌偏屋，用一根铁管和温室相连。门板用手背一碰就是热的。",enter:"boiler"});
  push(R6.nave,{id:"vestrystair",x:0,y:78,w:30,h:20,name:"THE VESTRY DOOR",
    en:"Low, dark, off the north aisle. A candle is burning on the other side of it, and has been for hours.",
    zh:"低矮、昏暗，在北侧廊边。门那一边点着一支蜡烛，已经点了好几个钟头。",enter:"vestry"});
  /* 03: the alley is reached from the dark room's own rear door */
  push(R3.dark,{id:"alleydoor",x:0,y:78,w:12,h:20,name:"THE ALLEY DOOR",
    en:"A rear door cut into the dark room wall, bolted, with a new hasp screwed on the outside. Cold night air comes under it.",
    zh:"暗房墙上开的一道后门，上了闩，外面新装了一只搭扣。夜里的冷气从门底下进来。",enter:"alley"});

  /* ---- new clues ---- */
  CLUES.cardlog=["CARD 1194","00:47:02 — pass 1194 locked studio one from the corridor. The log prints the number, not the holder’s name.","00:47:02，编号 1194 的工牌从走廊一侧锁上一号播音间。机器只记录卡号。"];
  CLUES.roster=["THE PUNCH CLOCK","Out at 00:46 and never back in. She clocked off, then walked the wrong way.","00:46 打卡出去，再没进来。她签了退，然后往错的那头走。"];
  C2.deadpair=["THE CUT PAIR","Line four's outside pair is factory-cut and green to the core. The call came from inside.","4 号线对外那对是厂家剪口，铜芯全绿。电话是从楼里打出去的。"];
  C2.roofdust=["THE UNTOUCHED BOX","Dust unbroken inside the junction box. Nobody has spliced anything from this roof.","接线盒里的灰尘完整。没人从这个屋顶复接过任何东西。"];
  C3.hasp=["THE NEW HASP","Screwed on from the outside two weeks ago. Someone has been locking the dark room against the people in it.","两周前从外面装上的搭扣。有人一直把暗房锁上，锁的是里面的人。"];
  C3.butts=["SIX CIGARETTES","Same brand, all smoked tonight, all down to the filter, behind the crates. He waited a long time.","同一个牌子，全是今晚抽的，全抽到滤嘴，就在木箱后面。他等了很久。"];
  C3.wheeltracks=["THE WHEEL TRACKS","Two thin tracks through the puddle, one way, going out. A heavy case with a bad wheel.","两道细轮印穿过水洼，单向，向外。一只轮子坏了的重箱子。"];
  C4.tacho=["THE TACHOGRAPH","Brake 02:14, release 02:18. Four minutes standing, in a machine that cannot lie.","02:14 制动，02:18 松开。静止四分钟，一台不会说谎的机器。"];
  C4.wedge=["THE WEDGE","A cut block under the dead-man pedal. The cab was meant to be left empty without an alarm.","死人踏板下楔着一块裁好的木头。这间驾驶室本来就打算空着离开而不报警。"];
  C5.ash=["THE SEED PACKET","A corner that did not burn, inked DIGITALIS, in the ash pan.","灰斗里一角没烧掉的种子袋，上面印着 DIGITALIS（洋地黄）。"];
  C5.stoke=["THE DAMP GLOVE","A woman's rubber glove on the boiler hook, damp inside. She opened the furnace herself.","锅炉钩上一只女人的胶手套，里面还是湿的。她自己开的炉门。"];
  C6.keyreg=["THE TOWER KEY","Only tower key. Out 22:50 to W. Hale; returned by W. Hale at 00:10.","唯一一把钟楼钥匙，22:50 由 W. Hale 借出，00:10 由 W. Hale 归还。"];
  C6.typeset=["THE SET TYPE","Page four set at 23:20: 'the bell rang twice at midnight', before it rang.","第四页 23:20 就排好：“午夜钟响两次”，在钟响之前。"];

  /* ---- people in the room ---- */
  push(ROOMS.corridor,{id:"wei",x:64,y:36,w:9,h:30,name:"THE ENGINEER",talk:1,
    en:"A man in a work shirt with headphones round his neck stands under the strobing tube with a toolbox at his feet, waiting for you to say something first.",
    zh:"一个穿工作衬衫、脖子上挂着耳机的男人站在闪着的灯管下，脚边一只工具箱，等你先开口。"});
  push(R2.roof,{id:"hesketh",x:71.5,y:17,w:12,h:66,name:"THE NIGHT PORTER",talk:2,
    en:"A porter in a soaked greatcoat under the stair head, torch down at his side, doing a round he did not expect to be caught doing.",
    zh:"楼梯口底下，一个门房，大衣湿透，手电垂在身侧，正走着一趟他没料到会被人撞见的巡查。"});
  push(R3.alley,{id:"mira",x:68,y:15,w:12,h:68,name:"THE WOMAN IN THE DOOR",talk:3,
    en:"An old woman stands in the alley doorway with one hand on the frame, as if she has been standing there since four and will keep standing there.",
    zh:"一个老妇人站在后巷门口，一只手搭在门框上，像是从四点起就站在那儿，还要一直站下去。"});
  push(R4.service,{id:"lena",x:17,y:18,w:12,h:62,name:"THE WOMAN IN THE VESTIBULE",talk:4,
    en:"Between the carriages, a woman in a coat with the collar up holds a notebook against her chest and watches the dark go past.",
    zh:"两节车厢之间，一个女人把大衣领子立起来，笔记本抱在胸前，看着黑从窗外过去。"});
  push(R5.boiler,{id:"ilya",x:77,y:17,w:15,h:73,name:"THE GARDENER",talk:5,
    en:"A broad man in a soot-marked sweater stands by the boiler with a hurricane lamp held low, not surprised, not pleased.",
    zh:"一个宽肩膀的男人穿着沾煤灰的毛衣站在锅炉旁，手里提着的风灯压得很低，不惊讶，也不高兴。"});
  push(R6.vestry,{id:"ambrose",x:27,y:12,w:15,h:72,name:"THE RECTOR",talk:6,
    en:"An old clergyman stands in the stone doorway with a candlestick at his chest, holding the light exactly where it will not reach his face.",
    zh:"一位老教士站在石门口，烛台举在胸前，把光正好举在照不到自己脸上的位置。"});

  ROOMS.studio.hs.forEach(function(o){ if(o.id==="phones") o.talk="ida"; });

  CLUES.weicard=["WEI'S CARD","His first read is 00:52 — five minutes after the studio was locked.","他的第一次刷卡是 00:52，比锁门晚五分钟。"];
  C2.portersleep=["THE PORTER'S ROUND","He never went up. Whatever happened on the roof, nobody stood on it.","他根本没上去。屋顶上的事，没有一个站在屋顶上的人做的。"];
  C3.mirahasp=["HER ANSWER","No screw of hers in that door in thirty years. Someone locks it from the street.","三十年她没在那扇门上拧过螺丝。是有人从街那一面把它锁上。"];
  C4.lenatacho=["HER NOTEBOOK","02:14 brake, 02:18 release, and a man with the van key in the dark.","02:14 制动，02:18 松开，还有一个在黑里拿着邮包车钥匙的人。"];
  C5.ilyaash=["HIS DRAWER","The digitalis came out of a locked drawer she had the key to.","洋地黄出自一只锁着的抽屉，那钥匙在她手里。"];
  C6.ambrosepage=["THE PROOF SHEET","He read page four at six in the morning and did not see the murder in it.","早上六点他读过第四页，却没看见里面那句谋杀。"];

  /* — the second answer, and what a witness puts in your hand — */
  CLUES.weilate=["THE QUARTER OF AN HOUR","His card says 00:52; his memory says ten past one. One of the two is a man covering a door.","卡上是 00:52，他记的是一点十分。两个时间里有一个，是替一扇门打掩护。"];
  CLUES.wclockslip=["THE PUNCH CLOCK","His card through the clock prints 00:52 in machine ink. A clock does not lie for a man.","他的卡打进打卡钟，00:52 是机器打的墨。钟不会替人撒谎。"];
  CLUES.ida4=["THE VOICE ON THE DESK","Ida logged line four: lit at 00:47, dark again at 00:51 — exactly where the duty log smudges. The voice on it is not on the roster.","Ida 记下 4 号线：00:47 亮起，00:51 又黑了——正好是值班日志蹭花的那一行。线上的声音不在排班表上。"];
  C2.heskgate=["THE STAIR DOOR","At 00:47 he held the stair door for somebody coming down, and did not look up.","00:47 他替一个下楼的人扶着楼梯门，没有抬头。"];
  C2.torchcut=["THE CUT IN TORCHLIGHT","Under the torch the shear is clean and tool-bright — cut from this side, in the rain, to kill the spark.","手电下断口平整、有工具亮痕——从这一侧剪的，挑在雨里做，为了不打火花。"];
  C3.mirabolt=["THE SOFT WHEEL","A barrow left her alley at four in the morning with a weight on it. One wheel runs soft.","凌晨四点有一辆压着重物的手推车推出她的巷子。一个轮子是偏的。"];
  C3.mirahaskey=["HER KEY","Thirty years of key will not turn a lock two years old. She was locked out of her own back door.","三十年的钥匙转不动一把两年的锁。她被锁在自己后门外面。"];
  C4.lenabag=["THE SHOULDER, NOT THE TROLLEY","The crate came up the van steps on a man's back at 02:14. Nobody signed for a trolley.","02:14 那只箱子是一个人背上邮包车的。没人签过推车。"];
  C4.lenasack=["THE NUMBER ON THE SACK","Her torn page and the sack agree: van four, 61. The manifest the hearing got says 44.","她撕下的那页和麻袋对上了：四号车，61。送到听证会那份运单写 44。"];
  C5.ilyahook=["THE HOOK","Warm at eleven, cold by six: the furnace door was opened after he banked it.","十一点钩子是温的，六点凉了：他压过火之后，炉门被人开过。"];
  C5.gloveseed=["THE MATCHING GLOVE","One glove, seed in the cuff. The other one is not in this house.","一只手套，袖口里是种子。另一只不在这栋房子里。"];
  C6.ambkey=["HOOK NINE","Out at evensong, back at half past midnight, both lines in the verger's hand. The first lie in twenty-two years.","晚祷借出，半夜半点还回，两行都是司事的字。二十二年里第一句假话。"];
  C6.ambtaghook=["THE SHINE ON THE BRASS","Hook nine is polished where a key turns, and the key has been gone since evensong.","九号钩上被钥匙磨得发亮，而钥匙从晚祷起就没回来。"];

  ITEMS.wcard={glyph:"▤",name:"WEI'S SPARE CARD",sub:"ITEM · STAFF CARD 1194 · EDGE WORN",img:"",
   en:"A staff card, number 1194, corners worn round by a pocket. He handed it over rather than be caught in one more small lie.\n\nThere is a punch clock at the far end of that corridor. It does not read cards. It prints them.",
   zh:"一张员工卡，编号 1194，边角被口袋磨圆了。他宁愿交出这张卡，也不愿再多担一句小谎。\n\n走廊尽头有一台打卡钟。它不读卡，它把时间打在卡上。"};
  ITEMS.hesktorch={glyph:"◍",name:"PORTER'S TORCH",sub:"ITEM · BRASS BODY · HALF A CHARGE",img:"",
   en:"A brass torch, heavy enough to be a weapon, and the lens is scratched across from years of being put down on concrete.\n\nHe kept his hand on it the whole time he was lying to you.",
   zh:"黄铜手电，重得能当武器，镜片被这些年放在水泥地上磨花了一道。\n\n他对着你说谎的时候，手一直没离开它。"};
  ITEMS.mirakey={glyph:"◍",name:"MIRA'S BACK-DOOR KEY",sub:"ITEM · IRON · THIRTY YEARS ON A RING",img:"",
   en:"An iron key on a ring with two others, all three worn bright at the same place. Thirty years of a back door, and none of the three fits the lock that is on it now.",
   zh:"一把铁钥匙，环上还挂着两把，三把都在同一个位置磨得发亮。三十年的后门，如今三把没有一把配得上门上的锁。"};
  ITEMS.lenapage={glyph:"◧",name:"TORN MANIFEST PAGE",sub:"ITEM · PAGE 11 · RAILWAY FORM",img:"",
   en:"Page eleven, torn out along the binding holes. Van four, weight 61, consigned to a greenhouse two counties east.\n\nThe copy that went to the hearing says 44.",
   zh:"第十一页，顺着装订孔撕下来的。四号车，61 公斤，收货方是东边两个郡外的一间温室。\n\n送到听证会那份副本上写的是 44。"};
  ITEMS.ilyaglove={glyph:"◍",name:"ONE WORK GLOVE",sub:"ITEM · SOAKED · RIGHT HAND",img:"",
   en:"A canvas work glove, soaked through and stiffening, seed caught in the cuff. The right hand.\n\nThe left one is not in the boiler house, and a man banking a fire does not take off one glove.",
   zh:"一只帆布工作手套，湿透、正在变硬，袖口卡着种子。右手。\n\n左手那只不在锅炉房里，而一个压火的人不会只摘一只手套。"};
  ITEMS.ambtag={glyph:"▧",name:"THE EMPTY KEY TAG",sub:"ITEM · BRASS · HOOK NINE",img:"",
   en:"A brass tag, stamped 9, on a split ring with nothing on it. The stamping is old and the brass is bright where a thumb has turned it for years.",
   zh:"一块铜牌，砸着 9 号，开口环上什么也没有。字很旧，铜却被手指捻了多年，亮得发白。"};

  TALK_U["wcard|corridor.clock"]={t:"THE PUNCH CLOCK · 00:52",clue:"wclockslip",sfx:"pick",
   en:"You feed his card into the slot. The clock bites it and prints the minute in its own ink: 00:52. Not ten past one. A man can be wrong about a night; a clock cannot be wrong about a minute it printed itself.",
   zh:"你把他的卡送进卡口。钟咬住卡，用自己的墨打上那一分钟：00:52。不是一点十分。人可以记错一个晚上；钟不会打错自己打出来的那一分钟。"};
  TALK_U["hesktorch|roof.head"]={t:"THE JOINT, IN TORCHLIGHT",clue:"torchcut",sfx:"pick",
   en:"The beam goes into the joint where the rain cannot follow. Both halves of the cable are sheared flat, bright as a cut nail, and the bright side faces the roof. It was cut from up here, in the rain, so the copper would not throw a spark into his face.",
   zh:"光探进雨打不到的接头。两段铜缆都剪得平平的，亮得像新剪的钉，而亮的那面朝着屋顶。是从这上面、在雨里剪的——免得铜在他脸上打火花。"};
  TALK_U["mirakey|alley.rdoor"]={t:"HER KEY IN THE NEW LOCK",clue:"mirahaskey",sfx:"pick",
   en:"The key goes in an inch and stops. New hasp, new ward, and thirty years of iron turns in her hand and does nothing at all. She has been locked out of the back door of her own shop.",
   zh:"钥匙插进去一寸就停住了。新搭扣、新锁芯，那把三十年的铁钥匙在她手里转了转，什么也没发生。她被锁在自己店面的后门外面。"};
  TALK_U["lenapage|service.sacks"]={t:"PAGE ELEVEN × THE SACKS",clue:"lenasack",sfx:"pick",
   en:"Page eleven says van four, weight 61. The stencil on the sacks says van four, 61. The manifest that reached the hearing says 44 — and 44 kilos is a crate one man can lift, which is exactly what a report needs it to weigh.",
   zh:"第十一页写着四号车、61 公斤。麻袋上的喷号也是四号车、61。可送到听证会那份运单上写的是 44——而 44 公斤的箱子一个人就能搬，报告正需要它这么重。"};
  TALK_U["ilyaglove|boiler.ash"]={t:"THE GLOVE × THE ASH PAN",clue:"gloveseed",sfx:"pick",
   en:"The ash pan kept what the fire did not burn: a cuff's worth of seed, pale and flat, the same shape as the packet in your pocket. And in the soot by the door, half a print — the left hand to this right glove.",
   zh:"灰盘替人收着火烧掉的东西：一袖口的种子，浅色、扁平，和口袋里那包一个形状。门边的煤灰里还有半个掌印——左手，正好配这只右手手套。"};
  TALK_U["ambtag|vestry.keys"]={t:"THE TAG × THE BOARD",clue:"ambtaghook",sfx:"pick",
   en:"You hold the tag against the board. Nine hooks, nine tags, nine shadows — except the ninth, where the brass is worn pale in a ring by a key turning, year after year. Somebody has taken the tower key and put it back so often that the hook remembers it.",
   zh:"你把牌子举到钥匙板前面。九个钩、九块牌、九道影子——只有第九道不对：铜被转动的钥匙磨出一圈浅色。有人拿钟楼钥匙拿得太勤，钩子都记住了。"};
})();

/* ============ the proof behind each file ============ */
var PROOFS={
 1:{title:"THE PROOF · ONE CARD, ONE MINUTE",
   timeline:[["00:46","SHEN LI","Clocks out, then walks back to studio one instead of the stairs.","打卡下班，却没有下楼，而是回到一号播音间。"],
             ["00:47","SHEN LI","Channel three down. Thirty seconds never reach the transmitter; the cart behind the fader keeps the only copy.","拉下三路推子。三十秒没能进发射机；推子后面那台卡座留下了唯一一份。"],
             ["00:47:02","CARD 1194","The studio door is locked from the corridor side. Hers.","门从走廊一侧锁上。她的卡。"],
             ["00:52","WEI","His pass is read for the first time at 00:52, five minutes after the lock.","他的工牌第一次被读取，比锁门晚五分钟。"]],
   means:"A fader pulled at the right second, a cart that kept what the air lost, and a card that locks a door from the outside. All three were on her side of the glass.",
   meansZ:"在正确那一秒拉下的推子、替广播留住声音的卡座，和一张能从外面锁门的卡。三样都在她那一侧。",
   opp:"Between 00:47:02 and 00:52, exactly one card touched this floor. Nobody else was up there at all.",
   oppZ:"00:47:02 到 00:52 之间，这一层只被一张卡刷过。那段时间楼上没有别人。",
   out:[["WEI","Behind the glass, asking whether it was rolling. His first read is 00:52, and the fader is not reachable through glass."],
        ["ZHOU","Off the roster at 22:10 in ink older than the page. He was not in this building at midnight."]]},
 2:{title:"THE PROOF · A CALL FROM INSIDE",
   timeline:[["two weeks ago","ALAN WU","Splices line four to the spare deck in the switch room, with a key that was never handed back.","把 4 号线复接到机房的备用卡座，用的钥匙一直没还。"],
             ["00:47","LINE 4","The deck starts. The phone fader on his console is already at the top of its travel.","卡座开始走带。他台面上的电话推子早就推到底了。"],
             ["00:47:30","ALAN WU","Takes the call on air. The booth log writes 04:13 as its length.","在直播里接起这通电话。记录把 04:13 写成它的长度。"],
             ["01:10","ALAN WU","Locks the booth from the control side, after you open the log.","你翻开记录之后，他从导播间一侧把门锁上。"]],
   means:"A spliced dead line, a deck already loaded, and a fader that was pushed before any phone rang.",
   meansZ:"一条复接的死线、一台早就装好带子的卡座，一只在电话响之前就推到底的推子。",
   opp:"The roof pair is still factory-cut and corroded to the core. Nothing came in from outside tonight, so the call was made in this building.",
   oppZ:"屋顶那一对还是厂家的剪口、铜芯全绿。今晚外面打不进来，所以这通电话是在这栋楼里做的。",
   out:[["K. ADEYEMI","Her voice is on the tape. A tape cannot pick up a handset, and she left this building six years ago."],
        ["MA","His tools are still in the room, but the splice is two weeks old. A retired man does not come back at night to solder one wire and leave the bright scar for you to find."]]},
 3:{title:"THE PROOF · THE DOOR THAT ONLY OPENED ONE WAY",
   timeline:[["23:50","DAN HALLORAN","Stands behind the crates long enough to smoke six cigarettes to the filter.","在木箱后面站到抽完六根烟，每根都到滤嘴。"],
             ["04:02","ED KESSLER","Carries the strongbox out through the dark room and the alley; a bad wheel on wet stone.","把保险箱从暗房搬出后巷；湿石地上，一只坏轮子。"],
             ["04:10","ED KESSLER","Shuts the light trap from outside, then sets the paper store alight.","从外面闩死暗房门，然后点了纸库。"],
             ["06:50","MIRA HALLORAN","Signs herself out of the ward at first light and comes straight here. The fire officer forces the door; she is the first one in.","天刚亮她签了退院，直接赶到这里。消防官撬开门，她是第一个进去的人。"]],
   means:"A door that bolts from the outside, a lit paper store, and one strip of film already in a dead man's hand.",
   meansZ:"一扇只能从外面闩住的门、一间被点着的纸库，还有一卷已经落在死人手里的底片。",
   opp:"The alley holds one set of wheel tracks going out and one set of shoes that never got in. Nobody else was behind that door.",
   oppZ:"后巷只有一串向外的轮印，和一串从没进过门的鞋印。门后没有第三个人。",
   out:[["MIRA","In the county hospital that night — her admission card is still folded in the ledger. And the figure in the doorway is six inches too tall for her."],
        ["TOMMY RUE","Signed off at six, asleep at his mother's by eight. The frame was exposed at 04:10."]]},
 4:{title:"THE PROOF · FOUR MINUTES AT A CLOSED STATION",
   timeline:[["02:14","MAREK","Brake applied in the cab. The tachograph takes the stop down in ink.","在驾驶室制动。行车记录纸把这次停车记进墨里。"],
             ["02:15","MAREK","Walks back three carriages, puts Brandt in the mail van, chains it.","往后走过三节车厢，把 Brandt 塞进邮包车，上链。"],
             ["02:18","MAREK","Releases the brake and re-seals the van with the wrong tag.","松开制动，用错铅封把车重新封上。"],
             ["02:40","MAREK","Writes a dash in the station column and tells the morning report: Falken.","在“车站”栏画一道横线，向早班报：Falken。"]],
   means:"The brake, a wedge under the dead-man pedal, and a seal that belongs to a different van.",
   meansZ:"制动、楔在死人踏板下的木块，和一枚属于别的车厢的铅封。",
   opp:"Only his key opens the mail van, and the train stood still for four minutes at a station that closed twenty-eight years ago.",
   oppZ:"只有他的钥匙能开邮包车；车在一个关了二十八年的站上停了四分钟。",
   out:[["DR. HESS","Signed a certificate at 23:10 and was in the dining car at 01:40 with four witnesses."],
        ["LENA VOSS","Her ticket runs the other way and her press pass is stamped for the hearing Brandt never reached."]]},
 5:{title:"THE PROOF · THE FLOWER WAS NOT THE MURDER",
   timeline:[["22:40","MRS. PENHALE","Opens the furnace herself, so the house stays warm and the paths stay empty.","自己去开炉子，让屋里整夜暖、园中小径没人走。"],
             ["23:20","MRS. PENHALE","Takes digitalis from the cabinet — combination stamped on a cabbage tag.","从柜里取洋地黄——密码就压在一枚甘蓝牌上。"],
             ["23:40","THE NIGHT GLASS","His heart stops. A doctor signs heart failure without opening him.","心脏停下。医生没解剖就签了心力衰竭。"],
             ["23:55","DR. AYLMER","Mounts a second orchid on the first and dyes the root.","把第二株兰花绑到第一株上，根上染色。"]],
   means:"A warm house, a cabinet she had the number for, and a bottle poured into a glass nobody watched.",
   meansZ:"一间暖屋子、一只有密码的柜子，和一瓶倒进没人看的杯子里的药。",
   opp:"The furnace door was opened by one hand tonight, and that glove is still hanging on the hook, damp inside.",
   oppZ:"今晚开炉门的只有一只手，那只手套还挂在钩上，里面湿着。",
   out:[["DR. AYLMER","She faked a flower, not a death. Her initials are on the thermometer chart at every hour of that night."],
        ["ILYA","Asleep in the bothy with the stove lit: ash warm, boots dry, and the path to the shed under two inches of water."]]},
 6:{title:"THE PROOF · A LIE SET IN TYPE",
   timeline:[["23:20","W. HALE","The burial entry is written in two inks; the hour is left blank for later.","葬仪记录用了两种墨，时辰空着留给后来。"],
             ["23:20","W. HALE","Sets the December sheet in type, including 'the bell rang twice at midnight'.","把十二月那版字排好，里头已有“午夜钟响两次”。"],
             ["23:40","ELLIS VANE","Goes off the bell floor. The rope above him is already cut.","从钟楼层坠落。他头顶那根绳已经断了。"],
             ["00:04","W. HALE","Stops the clock with his boot heel. A stopped clock cannot be cross-examined.","用靴跟停住钟。停住的钟不会被追问。"]],
   means:"A rope cut and waxed back together, a sentence set before the event, and a heel that stopped the one witness with a face.",
   meansZ:"一根剪断又涂蜡对回的绳、一句在事发前就排好的话，和一只停住唯一会露脸的证人的靴跟。",
   opp:"The tower key was signed out to one hand at 22:50 and back at 00:10. One hand, both ends of the night.",
   oppZ:"钟楼钥匙 22:50 借出、00:10 归还，都是同一只手。一只手的深夜，从头到尾。",
   out:[["RECTOR AMBROSE","In the vestry with two churchwardens from eleven until midnight, arguing about the roof the lead paid for."],
        ["LUCY VANE","Sat with the sexton's wife until a quarter past twelve. The snow keeps her prints going the other way."]]}
};
/* proofs are attached to the cases after the CASES table is built, further down */


/* ============ goal bar ============ */
var CASE_BRIEFS={
  1:{title:"消失的三十秒",question:"谁剪掉了直播里的三十秒？",
     hook:"00:47，电台三路突然断讯。你被锁在播音间里，墙上的钟刚好停在同一分钟。",
     pitch:"直播少了三十秒，墙钟也在那一刻停了。",board:"档案室的软木板"},
  2:{title:"断掉的热线",question:"谁让一条废弃热线重新响起？",
     hook:"04:13，早已切断的热线响了。来电人压低声音问：你还在录吗？",
     pitch:"早已切断的热线，凌晨四点又响了。",board:"交换机房的线路图"},
  3:{title:"定影液里的脸",question:"谁从外面锁住照相馆，又放了火？",
     hook:"歇业三十年的照相馆还亮着灯。一只标着「禁止冲洗」的信封留在底片柜里。",
     pitch:"歇业三十年的照相馆，灯还亮着。",board:"照相馆的柜台"},
  4:{title:"下车的人",question:"谁让夜车停在旷野里？",
     hook:"02:14，夜车停在离信号灯还有四英里的地方。引擎一直没熄火，有人却已经下车。",
     pitch:"夜车在旷野停下，有人提前下了车。",board:"服务车厢的书桌"},
  5:{title:"玻璃温室",question:"谁改写了温室主人死亡的经过？",
     hook:"温室主人死了，死亡证明上写着心力衰竭。药柜的瓶架上空了一格。",
     pitch:"死亡证明已经签好，药柜里少了一瓶。",board:"工具棚的工作台"},
  6:{title:"钟楼的最后一响",question:"谁动了钟楼上的绳子？",
     hook:"午夜的钟声多响了一次。一根本该断掉的绳子，仍好好挂在钟楼上。",
     pitch:"午夜多了一声钟响，绳子本该是断的。",board:"教堂中殿的长椅"}
};
function renderGoal(){
  var linked=deductionCount(), brief=CASE_BRIEFS[CASE.id];
  $("#deductionBtn").textContent="推理 "+linked+"/"+CASE.inference.rules.length;
  $("#deductionBtn").classList.toggle("hidden",S.done);
  $("#goalCnt").textContent=Object.keys(S.clues).length+"条";
  $("#goalTxt").textContent=S.done?"本案已结":deductionsComplete()?"去"+brief.board+"指认。":brief.question;
}
function showHow(){ var h=document.getElementById("how"); if(h)h.classList.remove("hidden"); }

var CASES=[
 {id:1,sub:"THE MINUTE THAT ISN'T",start:"studio",ending:ENDING1,
  blurb:"四间房 · 00:47 · 电台播音间",
  rooms:ROOMS,clues:CLUES,hints:HINTS,suspects:SUSPECTS,
  gate:["tape","file","li"]},
 {id:2,sub:"THE LINE THAT WAS CUT",start:"booth",ending:ENDING2,
  blurb:"三间房 · 04:13 · 死掉的热线",
  rooms:R2,clues:C2,hints:H2,suspects:SU2,
  gate:["voice","splice","karen"],
  hintIndex:function(){
    var i=0;
    if(S.clues.log)i=1;
    if(S.room==="switcher"||S.clues.splice)i=2;
    if(S.items.indexOf("tape2")>=0)i=3;
    if(S.clues.karen)i=4;
    if(S.clues.voice&&S.clues.splice&&S.clues.karen)i=5;
    return i;
  }},
 {id:3,sub:"THE FACE IN THE FIXER",start:"shop",ending:ENDING3,
  blurb:"三间房 · 1931 · 关了三十年的照相馆",
  rooms:R3,clues:C3,hints:H3,suspects:SU3,
  gate:["frame","watcher","kessler"],
  uses:{
   "dark.enlarger|neg":{t:"THE EASEL",img:IMG("z3-enlarger.jpg"),sfx:"good",clues:["frame"],
     en:"The carrier takes the strip. You bring the lamp up and the easel goes white, then grey, then a picture: the dark room door, open. Dan Halloran, half turned. And behind him, going out with the strongbox under one arm, a man in a long coat. The frame edge is burned with a time: 04:10.",
     zh:"底片夹吃进这条片子。你把灯推上去，相纸先白、再灰、再浮出画面：暗房的门开着。Dan Halloran 半转过身。他身后，一个穿长大衣的男人腋下夹着钱箱正往外走。底片边缘烧着一个时间：04:10。"},
   "shop.faces|print":{t:"THE WALL OF FACES",sfx:"good",clues:["watcher"],
     en:"You hold the wet print up beside the portraits. The coat, the slope of the shoulders, the way he stands with his weight on one leg — the same man is in portrait 58-12, holding the shop's keys in one hand like a man who owns the door.",
     zh:"你把湿相片举到肖像墙旁边。大衣、肩线的斜度、重心压在一条腿上的站法——同一个人出现在一张 编号 58-12 的肖像里，一手拎着店门钥匙，像拎着自己家的门。"},
   "shop.counter|print":{t:"THE COUNTER",
     en:"You lay the print face up on the counter, where a customer would stand to look at it. Thirty years late, and the shop finally has one honest picture in it.",
     zh:"你把相片正面朝上放在柜台上，放在顾客站着看片的位置。迟了三十年，这家店终于挂出一张诚实的照片。"}
  },
  hintIndex:function(){
    var i=0;
    if(S.room==="dark"||S.seen["dark.enlarger"])i=1;
    if(S.seen["dark.paper"]||S.clues.time)i=2;
    if(S.flags.cab3)i=3;
    if(S.items.indexOf("neg")>=0)i=4;
    if(S.clues.frame)i=5;
    if(S.clues.watcher&&S.clues.kessler)i=6;
    return i;
  }},
 {id:4,sub:"THE MAN WHO GOT OFF",start:"comp",ending:ENDING4,
  blurb:"两节车厢 + 驾驶室 · 02:14 · 停在旷野的夜车",
  rooms:R4,clues:C4,hints:H4,suspects:SU4,
  gate:["stop","seal","wire"],
  uses:{
   "service.desk|file":{t:"THE FILE · ON THE DESK",img:IMG("z4-log.jpg"),sfx:"good",clues:["stop"],
     en:"You open the file under the lamp, the way it would have been opened at a hearing. Page nine is the signal log for Falken junction: signal 14 to danger at 02:14. The same minute this train stopped, four miles short of the signal it was supposed to pass.",
     zh:"你在灯下摊开案卷，像在听证会上那样摊开。第九页是 Falken 道岔的信号日志：02:14，14 号信号转为危险。正是这趟车停下的那一分钟——离它本该通过的那个信号还有四英里。"},
   "comp.berth|file":{t:"THE BERTH",
     en:"You sit on the edge of the berth with the file open and read the witness statement twice. A man who wrote this down was not planning to miss a train.",
     zh:"你坐在铺沿，把证人陈述读了两遍。写下这些的人，不会打算错过一班车。"}
  },
  hintIndex:function(){
    var i=0;
    if(S.clues.ticket)i=1;
    if(S.room==="service"||S.clues.stop)i=3;
    if(S.flags.case4)i=4;
    if(S.clues.wire)i=5;
    if(S.clues.seal)i=6;
    if(S.clues.stop&&S.clues.seal&&S.clues.wire)i=7;
    return i;
  }},
 {id:5,sub:"THE ORCHID THAT ISN'T",start:"green",ending:ENDING5,
  blurb:"三间房 · 2478 · 雨夜的玻璃温室",
  rooms:R5,clues:C5,hints:H5,suspects:SU5,
  gate:["dose","heart","penhale"],
  uses:{
   "shed.cabinet|bottle":{t:"THE CLEAN RING",img:IMG("z5-cab.jpg"),sfx:"good",clues:["bottle","penhale"],
     en:"The bottle marked DIGITALIS · D-30 fits the clean ring exactly. Beside it, the last withdrawal is signed M. PENHALE. Behind the rack, a deed: four hundred thousand to the glasshouse, on proof of a new species, signed M. PENHALE.",
     zh:"标着「洋地黄 · D-30」的瓶子恰好吻合空位。旁边的领取记录末行签着 M. PENHALE。架子后藏着一份契约：四十万捐给温室，条件是必须证明一个新物种，签名 M. PENHALE。"},
   "green.orchid|bottle":{t:"THE ORCHID",
     en:"You hold the bottle up beside the flower. The blue stain at the base is the colour of the label, and the label has been gone over twice.",
     zh:"你把瓶子举到花旁边。根部那片蓝渍，和标签是同一种颜色；标签上的字被描过两遍。"},
   "green.bench|bottle":{t:"THE NIGHT GLASS",clues:["cup"],
     en:"The bottle and the night glass are side by side. Under the glass, the dispensing slip reads D-30. The tray docket says M. Penhale, 23:20.",
     zh:"你把瓶子放到夜杯旁边。杯底压着一张配药纸，写着 D-30。托盘旁的交接单是 M. Penhale，23:20。"}
  },
  hintIndex:function(){
    var i=0;
    if(S.clues.tag||S.seen["green.tag"])i=1;
    if(S.room==="shed")i=2;
    if(S.clues.graft)i=3;
    if(S.clues.heart)i=4;
    if(S.clues.bottle)i=5;
    return i;
  }},
 {id:6,sub:"THE BELL THAT RANG TWICE",start:"belfry",ending:ENDING6,
  blurb:"三间房 · 1861 · 钟响两下的教堂",
  rooms:R6,clues:C6,hints:H6,suspects:SU6,
  gate:["bell","clock","hale"],
  hintIndex:function(){
    var i=0;
    if(S.clues.bell)i=1;
    if(S.flags.chest6)i=3;
    if(S.clues.rope)i=4;
    if(S.clues.clock)i=5;
    if(S.clues.stops)i=6;
    if(S.clues.bell&&S.clues.clock&&S.clues.hale)i=7;
    return i;
  }}
];

/* ================= case-only helpers ================= */
function openCab3(){
  if(S.flags.cab3){
    showText("THE NEGATIVE CABINET","Already open. 1963 is a thin year: one envelope, and a card index nobody has touched since.","已经开了。1963 年很薄：一只信封，一本没人再翻过的客户卡。");
    return;
  }
  S.flags.cab3=1;
  showText("THE NEGATIVE CABINET",
    "The dials drop one after another and the 1963 drawer slides out. Inside: a card index — KESSLER, E. — sitting 58-12, paid cash — and one paper envelope, dated 04 NOV 1963, marked in red: DO NOT PRINT. Inside the envelope, a strip of 35mm, six frames, still in one piece.",
    "拨盘一格一格落下，1963 那格抽屉滑出来。里面是一本客户卡——KESSLER, E.——肖像编号 58-12，付现金——和一只纸信封，标着 1963 年 11 月 4 日，红笔写着：禁止冲洗。信封里是一条 35mm 底片，六格，完好。");
  setObjImg(IMG("z3-cab.jpg"));
  addItem({id:"neg",label:"▥ NEGATIVE STRIP"});
  addClue("neg"); addClue("kessler");
  sfx("good"); note("TAKEN · ONE STRIP");
}
function openCase4(){
  if(S.flags.case4){
    showText("THE SUITCASE","Open, and already read to the last page.","开着，已经读到最后一页了。");
    return;
  }
  S.flags.case4=1;
  showText("THE SUITCASE",
    "The four dials fall into place. Inside: shirts folded by a man who meant to arrive somewhere, a tin of tobacco, and a fourteen-page file from the Railway Board. SIGNAL 14 — FALKEN JUNCTION — NINE DEAD. Statement of I. BRANDT, witness. A photograph of a woman is paper-clipped to page one, and there is a receipt for a room in a town two stops past this one.",
    "四个拨盘齐齐落位。里面：一个打算抵达某地的人叠好的衬衫、一罐烟草，还有一份十四页的铁路委员会案卷。14 号信号——FALKEN 道岔——九人死亡。证人 I. BRANDT 的陈述。第一页别着一张女人的照片，还有一张住宿收据，地址在前面两站的小镇。");
  setObjImg(IMG("z4-case.jpg"));
  addItem({id:"file",label:"▤ THE INQUIRY FILE"});
  addClue("file");
  sfx("good"); note("OPENED · THE FILE");
}
function openCab5(){
  if(S.flags.cab5){
    showText("THE POISON CABINET","Open. Rows of numbered jars, the register on its ledge, and one clean ring with nothing in it.","开着。一排编号的药罐，登记簿搁在层板上，还有一圈干净的空位，上面什么都没有。");
    return;
  }
  S.flags.cab5=1;
  showText("THE POISON CABINET",
    "The hasp comes away. Inside: rows of apothecary jars, each with a number; a poison register on a ledge; and a rack with one clean ring where a brown bottle used to stand. The register's last line is in a different hand from the rest: DIGITALIS TINCTURE — 30 ML — M. PENHALE.",
    "锁扣脱开。里面：一排排编号的药罐；层板上一本毒物登记簿；一个架子上有一圈干净的空位，原本立着一只棕色瓶子。登记簿最后一行和前面不是同一个人的手：洋地黄酊——30 毫升——M. PENHALE。");
  setObjImg(IMG("z5-cab.jpg"));
  addClue("dose");
  sfx("good"); note("OPENED · THE REGISTER");
}
function openChest6(){
  if(S.flags.chest6){
    showText("THE IRON CHEST",
      "Open. An account book, a pencil stub, and a bill of sale that has already been read twice.",
      "开着。一本账册、一截铅笔，和一张已经被读过两遍的卖据。");
    return;
  }
  S.flags.chest6=1;
  showText("THE IRON CHEST",
    "The lid comes up. A cloth-bound account book, a pencil stub, and a folded bill of sale: forty feet of tower lead, sold by the foot, in three lots. Signed W. HALE, verger. The last entry is dated the third of this month — the night the rain came in over the organ.",
    "箱盖掀开。一本布面账册、一截铅笔，和一张折起的卖据：四十英尺钟楼铅皮，按尺卖，分三批。签名 W. HALE，司事。最后一笔写着这个月三号——雨水从风琴上方灌进来的那一夜。");
  setObjImg(IMG("z6-chest.jpg"));
  addClue("hale");
  sfx("good"); note("OPENED · THE ACCOUNT");
}

/* ============ case site sheets ============ */
var CASE_META={
 1:{place:"WDU RADIO · THIRD FLOOR",time:"00:40",
    note:"One lamp on. The rest of the building is dark.",
    zh:"WDU 电台 · 三楼 · 00:40。只亮着一盏灯，整栋楼都是黑的。"},
 2:{place:"TELEPHONE EXCHANGE · SUB-BASEMENT",time:"04:05",
    note:"Switchboard humming. No operator on the floor.",
    zh:"电话总机房 · 地下二层 · 04:05。交换机在响，值班的人不在。"},
 3:{place:"HALLORAN & SON, HIGH STREET · CLOSED 1993",time:"04:00",
    note:"No heating. The smell of fixer is still in the walls.",
    zh:"Halloran 父子照相馆 · 大街 · 1993 年歇业 · 04:00。没有暖气，墙里还有定影液的味。"},
 4:{place:"NIGHT TRAIN 402 · CARRIAGE THREE",time:"02:14",
    note:"Stopped in open country. Engine running, one farm light four miles off.",
    zh:"402 次夜车 · 第三节车厢 · 02:14。停在旷野里，引擎在转，四英里外一盏农舍灯。"},
 5:{place:"THE GLASSHOUSE · KEWANEE COUNTY",time:"23:10",
    note:"Rain inside the glass. Lamps on timers, half of them already off.",
    zh:"Kewanee 县的玻璃温室 · 23:10。玻璃内侧在漏雨，定时灯有一半已经灭了。"},
 6:{place:"ST MARY'S · THE TOWER",time:"23:30",
    note:"Bell weather. Wind in the louvres, and a rope that should not be whole.",
    zh:"圣玛丽教堂 · 钟楼 · 23:30。起风的钟楼天，百叶里有风声，还有一根本该断掉的绳。"}
};
CASES.forEach(function(c){
  c.meta=CASE_META[c.id];
  c.proof=PROOFS[c.id];
  c.inference=CASE_REASONING[c.id];
});

var savePrefix="case-escape-v3.case.v1.";
var memorySaves={};
var storageOK=!window.__MF_STORE_MEM;
var clockStart=null;
function caseTime(){
  return S.elapsed+(clockStart===null?0:Math.max(0,Date.now()-clockStart));
}
function pauseClock(){
  if(!S)return;
  S.elapsed=caseTime();
  clockStart=null;
}
function resumeClock(){
  if(S&&!S.done&&clockStart===null&&!document.hidden&&$("#menu").classList.contains("hidden"))clockStart=Date.now();
}
function readValue(key){
  try{return localStorage.getItem(savePrefix+key)}catch(e){storageOK=false;return null}
}
function writeValue(key,value){
  try{localStorage.setItem(savePrefix+key,value)}catch(e){storageOK=false}
}
function readCase(C){
  if(memorySaves[C.id])return memorySaves[C.id];
  try{
    var d=JSON.parse(readValue(C.id));
    if(d&&Object.prototype.hasOwnProperty.call(C.rooms,d.room)&&
       ["log","seen","roomsSeen","vocab","clues","flags","items"].every(function(k){return Array.isArray(d[k])}))
      return d;
  }catch(e){}
  return null;
}
function saveCase(){
  if(!CASE||!S)return;
  var data={room:S.room,elapsed:caseTime(),items:S.items.slice(),talk:S.talk,zh:S.zh,
    done:S.done,hintN:S.hintN,bad:S.bad,padTried:S.padTried,lastHint:S.lastHint};
  data.deductions=S.deductions;
  ["seen","roomsSeen","vocab","clues","flags","log"].forEach(function(k){data[k]=Object.keys(S[k])});
  memorySaves[CASE.id]=data;
  writeValue(CASE.id,JSON.stringify(data));
}
function countValue(v){return Number.isSafeInteger(v)&&v>=0?v:0}
function restoreCase(C,d){
  S={case:C.id,room:C.start,elapsed:0,seen:{},items:[],vocab:{},zh:false,armed:null,clues:{},
    flags:{},log:{},roomsSeen:{},talk:{},deductions:{},hintN:0,bad:0,padTried:false,done:false,pad:""};
  if(!d)return;
  S.room=d.room;
  S.elapsed=countValue(d.elapsed);
  S.bad=countValue(d.bad);
  S.hintN=countValue(d.hintN);
  S.zh=d.zh===true;
  S.done=d.done===true;
  S.padTried=d.padTried===true;
  if(C.hints.indexOf(d.lastHint)>=0)S.lastHint=d.lastHint;
  Object.keys(C.rooms).forEach(function(room){
    if(d.roomsSeen.indexOf(room)>=0)S.roomsSeen[room]=1;
    C.rooms[room].hs.forEach(function(o){
      var key=room+"."+o.id;
      if(d.seen.indexOf(key)>=0)S.seen[key]=1;
      if(d.log.indexOf(key)>=0)logObj(o,room);
    });
  });
  Object.keys(C.clues).forEach(function(k){if(d.clues.indexOf(k)>=0)S.clues[k]=1});
  if(C.id===1&&S.log["studio.console"])S.clues.fader=1;
  if(C.id===2&&S.clues.tape2)S.clues.deckroute=1;
  Object.keys(C.rooms).forEach(function(room){
    C.rooms[room].hs.forEach(function(o){
      if(o.retroactiveClue&&S.seen[room+"."+o.id])S.clues[o.clue]=1;
    });
  });
  if(d.deductions)C.inference.rules.forEach(function(rule){
    var pair=d.deductions[rule.id];
    if(matchPair(rule,pair)&&pair.every(function(k){return S.clues[k]}))S.deductions[rule.id]=pair.slice();
  });
  d.flags.forEach(function(k){if(typeof k==="string"&&/^[a-z][a-z0-9]*$/i.test(k)&&!(k in Object.prototype))S.flags[k]=1});
  d.vocab.forEach(function(w){if(typeof w==="string"&&/^[a-z][a-z'-]*$/.test(w)&&dictFind(w))S.vocab[w]=1});
  Object.keys(NPCS).forEach(function(k){
    var n=NPCS[k], t=d.talk&&d.talk[k];
    if(n.c!==C.id||!t)return;
    var st=S.talk[k]={asked:{},pressed:!!t.pressed,p2:!!t.p2};
    n.qs.forEach(function(q,i){if(t.asked&&t.asked[i])st.asked[i]=1});
  });
  d.items.forEach(function(id){
    if(typeof id==="string"&&Object.prototype.hasOwnProperty.call(ITEMS,id)&&S.items.indexOf(id)<0)S.items.push(id);
  });
}
function openMenu(){
  pauseClock();
  saveCase();
  stopAll();
  var ending=document.getElementById("end");
  if(ending)ending.remove();
  buildMenu();
  $("#menu").classList.remove("hidden");
  $("#menu .menubox").scrollTop=0;
  if(CASE)$("#menuAction").focus();
}
function chooseCase(C){
  if(C===CASE&&!S.done){
    $("#menu").classList.add("hidden");
    resumeClock();
    $("#menuBtn").focus();
    return;
  }
  startCase(C.id);
}
function startCase(n,replay){
  var C=null;
  CASES.forEach(function(x){if(x.id===n)C=x});
  if(!C)return;
  pauseClock();
  if(CASE&&!replay)saveCase();
  var saved=replay?null:readCase(C);
  CASE=C; ENDING=C.ending;
  ROOMS=C.rooms; CLUES=C.clues; HINTS=C.hints; SUSPECTS=C.suspects;
  $("#caseSub").textContent=CASE_BRIEFS[n].title;
  document.title="CASE 0"+C.id+" · "+C.sub;
  restoreCase(C,saved);
  $("#zhBtn").classList.toggle("on",S.zh);
  var inv=$("#invList"); inv.innerHTML="";
  var em=document.createElement("span"); em.className="inv-empty"; em.textContent="还没有道具";
  inv.appendChild(em);
  S.items.forEach(function(id){addItem({id:id,label:ITEMS[id].glyph+" "+ITEMS[id].name})});
  $("#card").classList.add("hidden"); $("#notes").classList.add("hidden");
  $("#pad").classList.add("hidden"); $("#accuse").classList.add("hidden");
  if($("#deduction").open)$("#deduction").close();
  var old=document.getElementById("end"); if(old)old.parentNode.removeChild(old);
  stopAll();
  $("#menu").classList.add("hidden");
  renderRoom(S.room);
  resumeClock();
  writeValue("active",String(n));
  saveCase();
  renderNotes();
  $("#vocabN").textContent=Object.keys(WORDBOOK).length;
  window.scrollTo(0,0);
  toastEl.classList.remove("on");
  if(S.done)showEnding();
}
function buildMenu(){
  var box=$("#menuList"); if(!box)return;
  box.innerHTML="";
  $("#saveInfo").textContent=storageOK?"调查进度自动保存在当前浏览器。":"当前环境只能暂存进度，关闭页面后可能丢失。";
  var progress=CASES.map(function(C){return readCase(C)});
  var closed=progress.filter(function(d){return d&&d.done}).length;
  var feature=CASE&&!S.done?CASE:CASES.find(function(C,i){return !progress[i]||!progress[i].done})||CASES[0];
  var featureBrief=CASE_BRIEFS[feature.id];
  var previous=progress[feature.id-1];
  $("#menuImage").src=feature.rooms[feature.start].img;
  $("#menuHook").textContent=featureBrief.hook;
  $("#menuAction").textContent=(previous?(previous.done?"查看卷宗":"继续调查"):"开始调查")+" · "+featureBrief.title;
  $("#menuAction").onclick=function(){chooseCase(feature)};
  $("#menuProgress").textContent=closed+" / "+CASES.length+" 已结案";
  CASES.forEach(function(C,i){
    var b=document.createElement("button");
    b.className="mcase";
    var saved=progress[i], brief=CASE_BRIEFS[C.id];
    var status=saved?(saved.done?"已结案 · 查看卷宗":
      "继续调查 · "+Object.keys(saved.deductions||{}).length+"/"+C.inference.rules.length+" 项推理"):(i===0?"推荐先玩":"开始调查");
    b.innerHTML='<b><span class="file-no">0'+C.id+'</span>'+brief.title+'</b>'+
      '<span class="case-hook">'+brief.pitch+'</span><span class="case-status">'+status+'</span>';
    b.onclick=function(){chooseCase(C)};
    box.appendChild(b);
  });
}
$("#menuBtn").onclick=function(e){e.stopPropagation();openMenu()};
$("#howOpen").onclick=function(e){e.stopPropagation();showHow()};
$("#howClose").onclick=function(e){e.stopPropagation();$("#how").classList.add("hidden")};
/* ============ boot ============ */
// Capture before controls stop propagation, then save after their handlers finish.
var queuedSave=null;
function queueSave(){
  if(queuedSave!==null)return;
  queuedSave=setTimeout(function(){queuedSave=null;saveCase()},0);
}
document.addEventListener("click",queueSave,true);
document.addEventListener("keydown",function(e){if(e.key==="Enter")queueSave()},true);
document.addEventListener("visibilitychange",function(){
  if(document.hidden){pauseClock();saveCase()}else resumeClock();
});
window.addEventListener("pagehide",function(){pauseClock();saveCase()});
window.addEventListener("pageshow",resumeClock);
var active=Number(readValue("active"));
if(CASES.some(function(c){return c.id===active}))startCase(active);
else openMenu();
