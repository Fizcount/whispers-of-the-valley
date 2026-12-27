'use strict';
const NPCS={
 maren:{name:'Maren',role:'Village elder',sheet:'blue',pal:{hair:'#d8d4d0',cloth:'#8a5a9e'},likes:'tea',
  bio:'Keeps the village ledger and the old garden. Speaks carefully, as though each word might wake something.',
  day:['village',20,9],eve:['village',17,16],night:['village',20,8]},
 bram:{name:'Bram',role:'Smith and carpenter',sheet:'green',pal:{hat:'#b06a48',cloth:'#7a4636'},likes:'ore',
  bio:'Loud hammer, quiet man. Lost an apprentice he cannot picture anymore.',
  day:['village',29,10],eve:['village',23,15],night:['village',29,10]},
 ilse:{name:'Ilse',role:'Herbalist',sheet:'blue',pal:{hair:'#a4532f',cloth:'#5f8a4c'},likes:'flower',
  bio:'Writes everything down because she has learned not to trust her own memory.',
  day:['village',11,23],eve:['meadow',10,14],night:['village',11,23]},
 orrin:{name:'Orrin',role:'Fisher',sheet:'green',pal:{hat:'#8fb6c8',cloth:'#3f6d86'},likes:'fish',
  bio:'Fishes Moonlake every dusk, waiting for someone whose face he has lost.',
  day:['lake',9,15],eve:['lake',11,17],night:['village',26,20]},
 pip:{name:'Pip',role:'Curious child',sheet:'blue',pal:{hair:'#e3b23c',cloth:'#d8664a'},scale:.82,likes:'berry',
  bio:'Hears the stones humming. Nobody else does, or nobody admits it.',
  day:['village',15,16],eve:['village',24,12],night:['village',24,8]},
 corvin:{name:'Corvin',role:'The masked warden',sheet:'ninja',pal:null,likes:'crystal',
  bio:'Guards the Forgotten Ruins. Has guarded them longer than one life should allow.',
  day:['ruins',18,15],eve:['ruins',18,15],night:['ruins',18,15]},
 lyra:{name:'Lyra',role:'A voice in the tower',sheet:'blue',pal:{hair:'#cfe8ff',cloth:'#9ec9ff'},alpha:.6,
  bio:'My sister. She has been holding the Bell so that I did not have to.',day:['tower',20,8],eve:['tower',20,8],night:['tower',20,8]}
};

const ITEMS={wood:'Wood',stone:'Stone',herb:'Valley herb',flower:'Moonflower',berry:'Brambleberry',ore:'Iron ore',crystal:'Ruin crystal',
 sunpetal:'Sunpetal',moth:'Silver moth',perch:'Lake perch',trout:'Moon trout',eel:'Old eel',plank:'Plank',kit:'Repair kit',tea:'Remembering tea',
 lantern:'Lantern',rod:'Fishing rod',pick:'Pickaxe',axe:'Woodcutter\'s axe',lakekey:'Drowned key',sunglass:'Sunglass',keyglass:'Keyglass',stew:'Warm stew',coin:'Frog coin',seed:'Garden seed',page:'Torn page',ribbon:'Blue ribbon'};

const RECIPES=[
 {out:'plank',need:{wood:3},at:0,desc:'Smoothed timber for building.'},
 {out:'kit',need:{plank:2,stone:2},at:1,desc:'Everything needed to mend a roof and a hearth.'},
 {out:'tea',need:{herb:3,flower:1},at:3,desc:'Ilse\'s recipe. It loosens what has been forgotten.'},
 {out:'rod',need:{plank:2,herb:2},at:4,desc:'A patient tool.'},
 {out:'lantern',need:{plank:1,ore:2,berry:1},at:5,desc:'Holds a steady flame against the dark.'},
 {out:'keyglass',need:{lakekey:1,crystal:3,sunglass:1},at:9,desc:'Lake, stone and sun, bound together.'},
 {out:'stew',need:{perch:1,herb:2},at:4,desc:'Restores your hearts.'}
];

/* Story steps: talk | go | spot | have | craft | sleep | puzzle | catch */
const CHAPTERS=[
{t:'The Road Into Hearthwood',intro:'I arrived with mud to my knees and a name I am only mostly sure of. Wren. The village lamps were already lit, as if someone expected me.',
 steps:[
 {o:'Speak with the elder by the tall house',t:'talk',who:'maren',d:['|The old woman looks at you for a long moment. Her hand tightens on her shawl.','Maren|You walked the north road at dusk? Nobody does that.','Wren|I don\'t remember starting. I remember a bell.','Maren|...We have no bell here. You are tired. There is an empty house with an orange roof. It is yours, if you want it.','Wren|Who lived there?','Maren|I can\'t recall. Isn\'t that strange? I sweep it every week.']},
 {o:'Look at your new house',t:'spot',map:'village',at:[9,10],label:'Doorframe',d:['|Two sets of height marks are cut into the doorframe. One ladder of notches has a W beside it. The other has been scraped away.','Wren|...Someone tried very hard to remove that.']},
 {o:'Go to your door and sleep',t:'sleep'}],
 done:'Maren gave me a house she claims not to remember anyone living in. There is a W on the doorframe. I have decided not to think about that until morning.'},
{t:'A House That Remembers',intro:'The roof leaks and the hearth is cold. A house wants mending before it will tell you anything.',
 steps:[
 {o:'Ask Bram the smith about repairs',t:'talk',who:'bram',d:['Bram|So you\'re the one in the orange house. Roof\'s half gone.','Bram|Bring me six wood. Trees along the lanes will give it. Then craft planks, and a repair kit. I\'ll teach you.','Wren|What do I owe you?','Bram|Nothing. I had an apprentice once who never charged anybody. Can\'t think of the name. Rule stuck, though.']},
 {o:'Gather 6 wood (axe the stumps and logs)',t:'have',item:'wood',n:6,keep:true},
 {o:'Gather 2 stone',t:'have',item:'stone',n:2,keep:true},
 {o:'Craft planks, then a repair kit',t:'craft',item:'kit'},
 {o:'Mend the hearth inside your house (at your door)',t:'spot',map:'village',at:[7,9],label:'Hearth',use:{kit:1},home:1,d:['|The new fire catches. Warmth reaches a loose stone behind the hearth.','|Behind it: a child\'s drawing of two girls holding one lantern.'],mem:0}],
 done:'I mended the hearth and it gave me back a drawing. Two girls, one lantern. My hand remembers holding the other end.'},
{t:'Voices in the Forest',intro:'Pip did not come home for breakfast. Bram says the child has been talking about stones that sing.',
 steps:[
 {o:'Ask Maren about Pip',t:'talk',who:'maren',d:['Maren|Pip went north, into the Whispering Forest. The child listens to things best left alone.','Maren|Please. My knees will not manage it.']},
 {o:'Enter the Whispering Forest (north road)',t:'go',map:'forest'},
 {o:'Find Pip among the standing stones',t:'spot',map:'forest',at:[28,9],label:'Pip',d:['Pip|Shhh. Listen. Low one, then the high one, then the middle, then the tiny one.','Wren|I can\'t hear anything.','Pip|You used to. They said so. They said, "the Keeper came back."','|For a moment you do hear it: LOW, HIGH, MIDDLE, SMALL. You know the next note before it comes.'],mem:1},
 {o:'Tell Maren what happened',t:'talk',who:'maren',d:['Maren|Pip is safe. Thank you. Did the child say anything odd?'],
  choice:{q:'What do you tell her?',a:[['The truth: the stones called me "Keeper".',{flag:'honest',rel:{maren:2},say:['Maren|...Sit down. No. Not yet. When I am certain, I will tell you what I can.'],dec:'I told Maren the stones called me Keeper.'}],['Only that Pip was playing.',{flag:'secretive',rel:{pip:1,maren:-1},say:['Maren|Playing. Good. Good.','|She does not look as though she believes you.'],dec:'I kept the word "Keeper" from Maren.'}]]}}],
 done:'The stones have an order: low, high, middle, small. I wrote it down because I no longer assume I will keep it.'},
{t:'The Herbalist\'s Ledger',intro:'Ilse keeps a ledger of everything the village has forgotten. It is thicker than the one of everything it remembers.',
 steps:[
 {o:'Visit Ilse the herbalist',t:'talk',who:'ilse',d:['Ilse|You\'ve got the look. Gaps.','Ilse|Read my ledger. "Tuesday: could not remember my husband\'s laugh." "Friday: did I have a husband?"','Ilse|There is a tea. Three valley herbs and one moonflower. I can never finish it — I forget why I started.']},
 {o:'Brew remembering tea (3 herbs, 1 moonflower)',t:'craft',item:'tea'},
 {o:'Drink it with Ilse',t:'talk',who:'ilse',use:{tea:1},d:['|The tea tastes of rain on stone.','|A kitchen. A woman younger than Maren — no, Maren, younger — plaiting your hair. "Hold still, Wrennie."','Wren|She\'s my mother.','Ilse|Who is?','Wren|...I had it. I just had it.'],mem:2}],
 done:'I drank Ilse\'s tea and remembered hands plaiting my hair. Someone called me Wrennie. I know whose voice it was. I am afraid to say it.'},
{t:'What the Lake Keeps',intro:'Things that fall into Moonlake are not lost, Orrin says. They are only waiting for a patient line.',
 steps:[
 {o:'Meet Orrin at Moonlake (east road)',t:'talk',who:'orrin',d:['Orrin|Sit. Don\'t talk for a bit.','Orrin|...Good. Most can\'t manage that. Make yourself a rod. Planks and a bit of herb for bait.','Orrin|Ten years ago something iron went into this lake. I saw who threw it. Can\'t see the face now. Just a blue ribbon.']},
 {o:'Craft a fishing rod',t:'craft',item:'rod'},
 {o:'Fish Moonlake until the iron thing bites',t:'catch',item:'lakekey'},
 {o:'Show Orrin the key',t:'talk',who:'orrin',d:['Orrin|That\'s it. There was a letter tied to it. I kept it. My wife\'s writing... I had a wife.','|He holds the letter out. His hand shakes too badly to open it.'],
  choice:{q:'What do you do?',a:[['Read it to him.',{flag:'read_letter',rel:{orrin:3},say:['|"If I forget you, Orrin, it is because Wren has rung the Bell. Do not blame the girl. She is trying to stop the grief."','Orrin|...Sela. Her name was Sela.','Orrin|Who is Wren? — Oh.'],dec:'I read Sela\'s letter aloud, even though it named me.'}],['Tell him it is too water-damaged.',{flag:'hid_letter',rel:{orrin:-1},say:['Orrin|Aye. Water. That\'ll be it.','|You keep the letter. The one legible line has your name in it.'],dec:'I hid Sela\'s letter because it had my name in it.'}]]},mem:3}],
 done:'The lake gave up a key. There was a letter with it. The writer believed I rang a bell and made her husband forget her.'},
{t:'The Door in the Stone',intro:'The key is too large for any door in the village. Orrin pointed north, past the forest, where the old people built.',
 steps:[
 {o:'Craft a lantern (ore comes from forest rocks)',t:'craft',item:'lantern'},
 {o:'Reach the Forgotten Ruins (north of the forest)',t:'go',map:'ruins'},
 {o:'Speak with the masked warden',t:'talk',who:'corvin',d:['Corvin|Stop. ...You.','Corvin|You came back without it. Without any of it.','Wren|Do you know me?','Corvin|I swore not to answer that. You made me swear. The door answers to the song of the stones, not to me.']},
 {o:'Wake the four rune stones in the song\'s order',t:'puzzle',id:'runes'}],
 done:'The warden says I made him swear to tell me nothing. The stones opened for me anyway. My hands knew the order.'},
{t:'The Names on the Wall',intro:'Behind the door: three tablets, and more names than a valley this small could ever have held.',
 steps:[
 {o:'Read the first tablet',t:'spot',map:'ruins',at:[8,8],label:'Tablet I',d:['|"We are the Vale-wrights. After the Long Winter our grief was so great no seed would take."','|"So we raised the Tower and hung in it a Bell that drinks sorrow."']},
 {o:'Read the second tablet',t:'spot',map:'ruins',at:[28,8],label:'Tablet II',d:['|"The Bell cannot tell sorrow from love, for they grow on one root."','|"It takes both. We called the taking the Hush, and we called the Hush peace."']},
 {o:'Read the third tablet',t:'spot',map:'ruins',at:[28,21],label:'Tablet III',d:['|"One Keeper rings. One Keeper holds. When the holder tires, the valley must choose again."','|The newest names are cut fresh: LYRA, holding. WREN, ringer.'],mem:4},
 {o:'Speak with Corvin',t:'talk',who:'corvin',d:['Corvin|Now you have read it. I am what is left of the last people who refused to forget.','Corvin|Maren will tell you to leave it alone. Will you tell her I am still here?'],
  choice:{q:'Do you trust Corvin?',a:[['"Your secret is safe. Help me."',{flag:'trust_corvin',rel:{corvin:3},say:['Corvin|Nobody has asked me for help in a very long time. Very well.'],dec:'I chose to trust the warden.'}],['"The village should know about you."',{flag:'told_on_corvin',rel:{corvin:-2,maren:2},say:['Corvin|Then tell them. They will forget by spring.'],dec:'I told Corvin the village should know about him.'}]]}}],
 done:'LYRA, holding. WREN, ringer. I have read those two lines until they stopped looking like words.'},
{t:'Sunfall',intro:'Sunfall Meadow holds a lamp festival each year. Nobody remembers what it is for. They hold it anyway, which may be the bravest thing I have seen.',
 steps:[
 {o:'Ask Ilse about the lamp festival',t:'talk',who:'ilse',d:['Ilse|My ledger says: "Light the four braziers as the sun travels. It is for the one who holds."','Ilse|The sun rises in the east, stands in the south, sets in the west... and at night, it sleeps north.']},
 {o:'Gather 3 sunpetals in Sunfall Meadow (south road)',t:'have',item:'sunpetal',n:3},
 {o:'Light the braziers as the sun travels',t:'puzzle',id:'braziers'},
 {o:'Sit beside the lit braziers',t:'spot',map:'meadow',at:[20,15],label:'Festival',give:{sunglass:1},d:['|The petals burn gold. A girl\'s voice, very close: "You always light the north one last, so I have something to wait for."','Wren|Lyra.','|In the ash lies a bead of clear gold glass.'],mem:5}],
 done:'I have a sister. Had. Have. She liked to wait for the north lamp. I lit it last without being told.'},
{t:'A Mother\'s Silence',intro:'I know whose voice called me Wrennie. It is time she heard me say so.',
 steps:[
 {o:'Sleep on it',t:'sleep'},
 {o:'Confront Maren',t:'talk',who:'maren',d:['Wren|You plaited my hair.','|The ledger slips from her hands.','Maren|When the Bell rang, it took you from me and me from you. I kept one thing. I kept that there was someone I must not remember.','Maren|You asked me to. You said if I remembered, I would go up after your sister and die there.'],
  choice:{q:'What do you say to your mother?',a:[['"You kept your promise. I forgive you."',{flag:'forgave',rel:{maren:4},say:['|She weeps without any sound at all, and holds your face.','Maren|Then finish it however you must. I will be at the bottom of the stairs.'],dec:'I forgave my mother.'}],['"You let me wander lost. That was not love."',{flag:'blamed',rel:{maren:-3},say:['Maren|No. Perhaps it was only fear.','|She closes the door softly. That is worse than if she had slammed it.'],dec:'I told my mother her silence was not love.'}],['"I need time."',{flag:'waited',rel:{maren:1},say:['Maren|I have had ten years. Take some.'],dec:'I asked my mother for time.'}]]},mem:6}],
 done:'Maren is my mother. I chose what to say to her and I cannot unsay it.'},
{t:'The Keyglass',intro:'The Tower has no lock that iron alone can open. Lake, stone and sun must go in together.',
 steps:[
 {o:'Ask Bram for a pickaxe',t:'talk',who:'bram',give:{pick:1},d:['Bram|Crystal? From the ruins? Take my old pick.','Bram|...That was the apprentice\'s. Wren. Huh. Where did that come from?','|He stares at you, and then very deliberately at his anvil.','Bram|Bring it back in one piece, lass. And yourself.'],mem:7},
 {o:'Mine 3 ruin crystals',t:'have',item:'crystal',n:3,keep:true},
 {o:'Craft the Keyglass',t:'craft',item:'keyglass'}],
 done:'I was Bram\'s apprentice. The Keyglass is warm in my pocket, like a held hand.'},
{t:'The Climb',intro:'The Old Tower stands east of Sunfall. I have been avoiding looking at it since the day I arrived.',
 steps:[
 {o:'Enter the Old Tower (east of the meadow)',t:'go',map:'tower'},
 {o:'Read the Keeper\'s log',t:'spot',map:'tower',at:[10,20],label:'Log',d:['|The handwriting is yours.','|"The fever took half the children. The village cannot stand up. I will ring it once, just once, to take the worst of it."','|"Lyra says she will hold the clapper so it does not take everything. I have said no. She has already gone up."'],mem:8},
 {o:'Sound the three chime jars as the log describes',t:'puzzle',id:'bells'},
 {o:'Speak to your sister',t:'talk',who:'lyra',d:['Lyra|Wren. You got tall. No — you were already tall. I got stuck.','Lyra|I can hold it one more night. Maybe two. Then it drinks everything, or someone decides.','Lyra|Go home first if you like. See them. Then come up and put your hand on the Heart.'],mem:9}],
 done:'She is here. She has been here the whole time, holding the Bell shut around the worst of what I did.'},
{t:'The Last Bell',intro:'Nothing is left to find out. There is only what to do. I may take as long as I like before I climb.',
 steps:[
 {o:'When you are ready, touch the Heart of the Bell',t:'spot',map:'tower',at:[20,6],label:'Heart',final:true,d:[]}],
 done:''}
];

/* Optional side quests */
const QUESTS={
 anvil:{who:'bram',name:'The Cold Anvil',from:1,need:{ore:4},offer:'Bram|My forge has been cold since I lost my nerve. Four iron ore would get it roaring. You\'ll need patience: rocks in the forest.',done:'Bram|Hear that ring? Here — better axe head. You\'ll get more from every tree.',reward:{},perk:'axe+',rel:4},
 moths:{who:'ilse',name:'Silver Wings',from:3,need:{moth:3},offer:'Ilse|Silver moths come out after eight at night, in forest and meadow. I want to draw three before I forget what they look like.',done:'Ilse|Look at them. I\'ll let them go. Take some stew; you look thin.',reward:{stew:2},rel:4},
 bigfish:{who:'orrin',name:'The Old Eel',from:4,need:{eel:1},offer:'Orrin|There\'s an eel older than me in that water. Bites in rain or after dark.',done:'Orrin|Ha! Put him back. Some things should stay remembered. You can have the deeper spot now.',reward:{},perk:'fish+',rel:4},
 frogs:{who:'pip',name:'The Frog King\'s Coins',from:2,need:{coin:3},offer:'Pip|The stone frog lost three coins. One in the forest, one by the lake, one in the meadow. He\'s VERY upset.',done:'Pip|He says thank you. He says take my lucky ribbon. It was in my pocket and I don\'t know whose it is.',reward:{ribbon:1},rel:4},
 garden:{who:'maren',name:'The Fallow Garden',from:3,need:{flower:4,berry:4},offer:'Maren|The garden has not bloomed since... since. Four moonflowers and four brambleberries to seed it.',done:'Maren|Look. Just look at it. The village will like this.',reward:{},perk:'garden',rel:4},
 pages:{who:'corvin',name:'A Warden\'s Name',from:7,need:{page:3},offer:'Corvin|I have forgotten my own name. Three pages of my journal are scattered: forest, meadow, tower steps or ruins.',done:'Corvin|...Corvin was only a bird I liked. My name is Aurel. Thank you.',reward:{},rel:5}
};

const MEMORIES=[
 'Two girls carry one lantern. The smaller one insists on the handle.',
 'A song of four stones, sung to a child who could not sleep.',
 'My mother plaiting my hair. "Hold still, Wrennie."',
 'A blue ribbon on an iron key, and black water closing over it.',
 'Carving my own name beneath my sister\'s, so she would not be alone on the wall.',
 'Lyra waiting for the north lamp.',
 'Asking my mother to forget me, and watching her agree.',
 'Bram teaching me to strike hot iron. "Gently. It\'s listening."',
 'Ink, fever, and the sentence "I will ring it once."',
 'Lyra on the stair above me, laughing, already half light.',
 'The smell of this house in first snow. We made stew and burnt it.',
 'The whole valley singing together, long ago, so no one had to carry a grief alone.'
];
/* hidden memory / item spots: need = tool */
const SECRETS=[
 {id:'m10',map:'forest',at:[6,22],label:'Hollow stump',need:'lantern',mem:10,text:'|Inside the stump, wrapped in oilcloth, a recipe card: "STEW (Lyra\'s, do not burn)."'},
 {id:'m11',map:'ruins',at:[6,23],label:'Buried mosaic',need:'pick',mem:11,text:'|You clear the stone. A mosaic of a whole village singing around the Tower. No Keeper. No Bell. Everyone holds one end of a long ribbon.',flag:'song'},
 {id:'d1',map:'village',at:[33,23],label:'Weathered note',text:'|"Note to self: you had a brother. You did. Read this every morning." — unsigned'},
 {id:'d2',map:'lake',at:[30,22],label:'Bottle',text:'|"The fish do not forget the hook. Why should we want to?" — Sela'},
 {id:'d3',map:'meadow',at:[33,6],label:'Carved post',text:'|"Lamps for the one who holds. If you do not know who that is, light them harder."'},
 {id:'d4',map:'ruins',at:[20,23],label:'Cracked slab',text:'|"A grief shared by a hundred weighs what a sparrow weighs." — Vale-wright proverb'},
 {id:'c1',map:'forest',at:[33,22],label:'Glint',item:'coin'},{id:'c2',map:'lake',at:[7,6],label:'Glint',item:'coin'},{id:'c3',map:'meadow',at:[6,22],label:'Glint',item:'coin'},
 {id:'p1',map:'forest',at:[14,5],label:'Torn page',item:'page',quest:'pages'},{id:'p2',map:'meadow',at:[30,23],label:'Torn page',item:'page',quest:'pages'},{id:'p3',map:'ruins',at:[31,14],label:'Torn page',item:'page',quest:'pages'}
];

const PUZZLES={
 runes:{map:'ruins',names:['Low stone','High stone','Middle stone','Small stone'],at:[[12,12],[24,12],[24,19],[12,19]],order:[0,1,2,3],shuffle:false,hint:'Pip\'s song: low, high, middle, small.',reward:'|The four notes hang together. The great door grinds open.'},
 braziers:{map:'meadow',names:['North brazier','East brazier','South brazier','West brazier'],at:[[20,11],[25,15],[20,19],[15,15]],order:[1,2,3,0],hint:'East, then south, then west; north last.',reward:'|Four flames lean toward one another.'},
 bells:{map:'tower',names:['Tall chime jar','Round chime jar','Little chime jar'],at:[[15,14],[20,14],[25,14]],order:[2,0,1],hint:'The log margin reads: "little, tall, round — the way she said goodnight."',reward:'|The stair above you fills with pale light.'}
};

const ENDINGS={
 quiet:['The Quiet Valley','neutral','You ring the Bell, gently, once. Lyra sighs and holds on. By spring the village is peaceful again, and you sweep a house whose doorframe puzzles you. It is not unhappy. That is the trouble with it.'],
 hearth:['Hearth and Home','good','You break the clapper. Ten years return in a single night of crying and knocking on doors. Because these people had come to love you as you are now, they hold you through it. Lyra walks down the stairs on unsteady legs, and the orange house has two beds again.'],
 price:['The Price of Remembering','bittersweet','The Bell splits. Everything returns, the fever included. You had not built enough between you to carry it. Some families leave on the north road. Orrin stays by the water. Lyra is free, and you are both very quiet for a long time.'],
 hush:['The Hush','tragic','You strike the Bell in anger, with no one at your back. It does not break. It drinks. In the morning a stranger walks into Hearthwood with mud to her knees, and an old woman looks at her for a long moment.'],
 keeper:['Keeper Again','bittersweet','You take the clapper from your sister\'s hands. She goes down into the light, asking your name. You tell her. She will not keep it, but she keeps your lantern.'],
 road:['The Stranger Leaves','neutral','You set the Keyglass on the stair and walk out of the valley. Past the last marker the memories thin like mist. Somewhere behind you a voice is still holding on.'],
 wardens:['Two Keepers','secret','Corvin climbs beside you. Two can hold what one cannot, turn and turn about. Lyra goes home. On alternate seasons you come down, and someone has always kept your house warm.'],
 everyone:['A Grief Shared','true','You do not ring the Bell and you do not break it. You open the doors. Maren, Bram, Ilse, Orrin, Pip and the warden climb the stair, and you sing the old song: low, high, middle, small. Each takes one end of the ribbon. The Bell grows silent because no one needs it to drink. Grief comes back, and it weighs what a sparrow weighs.'],
 dawn:['Lyra\'s Dawn','secret','You tie Pip\'s blue ribbon to the clapper and give the Bell every memory you have recovered, all at once. It is full. It sleeps forever. Lyra remembers everything. You remember nothing, and she sits beside you each morning, patient, beginning again.'],
 cold:['Cold Lantern','tragic','You tell the Bell to take all of it: her, them, yourself. It obeys completely. The valley is very calm. No lamps are lit at Sunfall that year, or again.']
};

const CHAT={
 maren:['The garden was red once. I think.','Eat something. ...Why did that come out so sharp? Forgive me.','Some nights I lay two bowls and cannot say why.'],
 bram:['Iron remembers its shape. Lucky iron.','Hot day, cold day, hammer doesn\'t care.','You hold that axe like someone taught you properly.'],
 ilse:['Dry the herbs stem-up. I wrote that on the ceiling.','If I greet you twice, be kind about it.','Moonflowers open when nobody is looking. I have tested this.'],
 orrin:['Fish don\'t rush. Neither should you.','Rain brings the old ones up.','Somebody used to bring me bread out here.'],
 pip:['The frog stone is a king. Obviously.','I counted nine hums yesterday!','Do you want to see my best stick?'],
 corvin:['The stones are patient. I am learning.','Go carefully where the shadows pool.','I recite the names every dawn. All of them.'],
 lyra:['Still holding. Don\'t look like that.','Tell me what the snow is doing.','You light the north one last.']
};

/* Narrative expansion: existing interactions only. */
const STORY_SCENES = [
 ['|The lamps are not all lit. One dark window watches you from the end of the lane.','Maren|If you hear singing after midnight, do not follow it. Not because it is dangerous. Because you might know the words.'],
 ['|Bram presses a bent nail into your palm. It is warm from his hand.','Bram|A roof is a promise. You mend it, and somebody gets to sleep through the rain.','|Under the drawing, a second line of charcoal: the smaller girl has drawn herself holding the lantern.'],
 ['Pip|I told them you would come back. They said stones cannot talk. They also said I was making up the song.','Wren|What if the stones are wrong?','Pip|Then we can be wrong together.'],
 ['Ilse|I used to leave a space after every entry. For corrections. Now I think I was leaving room for people.','|She turns the ledger around. A space beside your name is the width of a hand.'],
 ['Orrin|She tied the key to a ribbon so I could find it in the dark. I remember that much.','|He looks at the water as if waiting for it to contradict him.'],
 ['Corvin|I have spent ten years making sure no one walks through that door alone.','Wren|And if I am the one who should not go through?','Corvin|Then I suppose I finally get to break my oath.'],
 ['|There are scratches beside the names, tiny marks made by someone learning to write.','Corvin|They taught their children the names of the dead. Then they taught the Bell to take them away.','Wren|Which was the kinder lesson?','Corvin|I have asked that question every morning.'],
 ['Ilse|We used to light the last lamp for the person who could not come home. Nobody told us to stop. We simply forgot to begin.','|In the firelight, a small hand seems to reach for yours. It is gone before you can turn.'],
 ['Maren|I kept your cup. I put it away whenever someone asked why I had two.','Wren|Did you ever want to tell me?','Maren|Every day. That is not the same as being brave enough.'],
 ['Bram|I thought I had lost an apprentice. Turns out I lost the part of my life where I taught you.','|He sets down the hammer.','Bram|Whatever waits up there, you need not earn your way back here.'],
 ['Lyra|I thought if I held on long enough, you would forget the sound and come home.','Wren|I did come home. I just took the long way.','Lyra|Then tell me about it. Tell me something that happened while I was here.']
];
STORY_SCENES.forEach((lines,i)=>{
 const steps=CHAPTERS[i].steps;
 const target=steps.find(s=>s.d&&s.d.length&&s.t==='talk') || steps.find(s=>s.d&&s.d.length);
 if(target) target.d.push(...lines);
});
