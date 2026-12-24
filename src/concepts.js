// What the islanders have words for, and the ways those words can move.
//
// CONCEPTS   id | gloss | part of speech | how fast it gets replaced (1 slow .. 5 fast) | group
// SHIFTS     a word for A comes to mean B, with a real language that did it
// COMPOUNDS  a new word for X built out of A + B, with a real language that did it

const LIST = `
water|water|n|1|nature
river|river|n|2|nature
sea|sea|n|2|nature
rain|rain|n|2|nature
stone|stone|n|1|nature
mountain|mountain|n|2|nature
sand|sand|n|3|nature
earth|earth|n|2|nature
sky|sky|n|3|nature
cloud|cloud|n|3|nature
sun|sun|n|1|nature
moon|moon|n|2|nature
star|star|n|1|nature
wind|wind|n|2|nature
fire|fire|n|1|nature
smoke|smoke|n|2|nature
ash|ash|n|3|nature
ice|ice|n|3|nature
night|night|n|1|time
day|day|n|2|time
year|year|n|2|time
winter|winter|n|2|time
month|month|n|3|time
dawn|dawn|n|4|time
island|island|n|3|place
cape|headland|n|4|place
spring|spring|n|4|place
forest|forest|n|3|place
field|field|n|3|place
path|path|n|3|place
harbour|harbour|n|4|place
tree|tree|n|2|plant
wood|wood|n|3|plant
leaf|leaf|n|2|plant
root|root|n|2|plant
bark|bark|n|3|plant
seed|seed|n|2|plant
grass|grass|n|3|plant
flower|flower|n|4|plant
person|person|n|3|people
man|man|n|3|people
woman|woman|n|2|people
child|child|n|4|people
mother|mother|n|1|people
father|father|n|1|people
brother|brother|n|2|people
sister|sister|n|2|people
kin|kin|n|4|people
friend|friend|n|4|people
guest|guest|n|4|people
enemy|enemy|n|4|people
chief|chief|n|5|people
servant|servant|n|5|people
name|name|n|1|people
god|god|n|3|spirit
spirit|spirit|n|4|spirit
song|song|n|4|spirit
dream|dream|n|3|spirit
death|death|n|3|spirit
head|head|n|3|body
eye|eye|n|1|body
ear|ear|n|1|body
nose|nose|n|1|body
mouth|mouth|n|3|body
tooth|tooth|n|1|body
tongue|tongue|n|1|body
hand|hand|n|2|body
finger|finger|n|4|body
foot|foot|n|2|body
leg|leg|n|4|body
knee|knee|n|2|body
belly|belly|n|4|body
heart|heart|n|1|body
bone|bone|n|2|body
blood|blood|n|2|body
skin|skin|n|3|body
hair|hair|n|3|body
breath|breath|n|3|body
voice|voice|n|4|body
tear|tear|n|3|body
beast|beast|n|4|animal
dog|dog|n|3|animal
wolf|wolf|n|4|animal
bear|bear|n|5|animal
deer|deer|n|4|animal
goat|goat|n|3|animal
sheep|sheep|n|3|animal
cow|cow|n|2|animal
seal|seal|n|5|animal
bird|bird|n|3|animal
gull|gull|n|4|animal
owl|owl|n|4|animal
fish|fish|n|2|animal
whale|whale|n|4|animal
snake|snake|n|4|animal
worm|worm|n|4|animal
louse|louse|n|1|animal
bee|bee|n|3|animal
egg|egg|n|2|animal
feather|feather|n|3|animal
wing|wing|n|3|animal
horn|horn|n|2|animal
tail|tail|n|3|animal
honey|honey|n|2|food
milk|milk|n|3|food
meat|meat|n|4|food
food|food|n|4|food
bread|bread|n|4|food
salt|salt|n|2|food
house|house|n|3|home
door|door|n|3|home
hearth|hearth|n|4|home
wall|wall|n|4|home
bed|bed|n|4|home
bowl|bowl|n|5|home
boat|boat|n|3|home
net|net|n|3|home
rope|rope|n|4|home
knife|knife|n|4|home
corner|corner|n|5|home
language|language|n|4|mind
word|word|n|3|mind
thing|thing|n|5|mind
one|one|num|1|number
two|two|num|1|number
three|three|num|1|number
five|five|num|2|number
i|I|pro|1|small
you|you|pro|1|small
my|my|pro|1|small
who|who|pro|1|small
this|this|pro|2|small
all|all|pro|3|small
not|not|adv|1|small
in|in|prep|3|small
on|on|prep|3|small
from|from|prep|3|small
big|big|adj|4|quality
small|small|adj|4|quality
long|long|adj|2|quality
new|new|adj|1|quality
old|old|adj|3|quality
good|good|adj|4|quality
bad|bad|adj|5|quality
white|white|adj|2|quality
black|black|adj|3|quality
red|red|adj|2|quality
green|green|adj|3|quality
warm|warm|adj|3|quality
cold|cold|adj|3|quality
full|full|adj|2|quality
sweet|sweet|adj|3|quality
bitter|bitter|adj|4|quality
brave|brave|adj|5|quality
sad|sad|adj|5|quality
eat|eat|v|2|deed
drink|drink|v|1|deed
sleep|sleep|v|2|deed
die|die|v|3|deed
see|see|v|2|deed
hear|hear|v|2|deed
know|know|v|3|deed
say|say|v|3|deed
sing|sing|v|3|deed
walk|walk|v|4|deed
come|come|v|2|deed
go|go|v|3|deed
give|give|v|1|deed
take|take|v|3|deed
carry|carry|v|3|deed
hold|hold|v|3|deed
stand|stand|v|1|deed
sit|sit|v|2|deed
dwell|dwell|v|4|deed
fall|fall|v|3|deed
burn|burn|v|2|deed
bite|bite|v|2|deed
grow|grow|v|3|deed
love|love|v|3|deed
fear|fear|v|4|deed
weep|weep|v|3|deed
laugh|laugh|v|3|deed
iron|iron|n|2|late
plough|plough|n|4|late
mill|mill|n|3|late
window|window|n|4|late
coin|coin|n|5|late
bell|bell|n|3|late
glass|glass|n|4|late
book|book|n|3|late`;

const THIRD = { go: 'goes', carry: 'carries' };
const PLURAL = { man: 'men', woman: 'women', child: 'children', foot: 'feet', tooth: 'teeth', louse: 'lice', wolf: 'wolves', knife: 'knives', leaf: 'leaves', person: 'people', enemy: 'enemies', body: 'bodies', sheep: 'sheep', deer: 'deer', fish: 'fish', glass: 'glasses', loaf: 'loaves', sky: 'skies', belly: 'bellies', bone: 'bones', grass: 'grasses', dwarf: 'dwarves' };
// things English does not count: "the bread", "full of bread"
const MASS = new Set('water rain sand earth fire smoke ash ice wood bark grass kin death blood skin hair honey milk meat food bread salt iron glass'.split(' '));

export const CONCEPTS = LIST.trim().split('\n').map((l, i) => {
  const [id, gloss, pos, rate, group] = l.split('|');
  return {
    i, id, gloss, pos, rate: +rate, group,
    third: pos === 'v' ? THIRD[id] || gloss + 's' : undefined,
    plural: pos === 'n' ? (MASS.has(id) ? gloss : PLURAL[id] || gloss + 's') : undefined,
  };
});
export const byId = Object.fromEntries(CONCEPTS.map((c) => [c.id, c]));
export const ci = (id) => { const c = byId[id]; if (!c) throw new Error('no concept ' + id); return c.i; };

// Things nobody had a word for at first, and the year they turn up.
export const INVENTIONS = { iron: 800, plough: 1050, mill: 1400, window: 1300, coin: 1650, bell: 1850, glass: 2050, book: 2300 };

export const SHIFTS = `
moon>month|The same step English took from moon to month.
sun>day|Hungarian nap is both the sun and a day.
winter>year|Old English counted age in winters.
tongue>language|Latin lingua was the tongue in your mouth first.
head>chief|English chief and chef both go back to Latin caput, “head”.
head>cape|English cape is another child of Latin caput, “head”.
nose>cape|English ness, as in Inverness and Sheerness, belongs with nose.
breath>spirit|Latin spiritus was simply breath.
wind>breath|Latin anima, “breath, soul”, is kin to Greek anemos, “wind”.
hand>five|Across the Pacific, lima is both “hand” and “five”.
skin>bark|Indonesian kulit is skin on you and bark on a tree.
bark>book|Latin liber was bark before it was a book.
leaf>book|We still turn the leaves of a book.
tree>wood|Danish træ is a tree and also what a table is made of.
wood>forest|French bois and English wood both mean the stuff and the place.
wood>tree|Welsh pren is wood, and on the older pages it is a tree.
mouth>door|Latin ostium, “doorway”, comes from os, “mouth”.
mouth>harbour|Plymouth and Falmouth are harbours named for a mouth.
hearth>fire|Latin focus was the hearth. Its child, French feu, is the fire.
hearth>house|In medieval tax rolls a household was counted as one hearth.
bowl>head|Latin testa was a clay pot. French tête is a head.
bowl>boat|English calls both of them a vessel.
beast>deer|German Tier is any animal. English deer used to be.
food>meat|In Old English, meat was any food.
stone>cloud|Old English clūd was a lump of rock. It went up.
cloud>sky|Old Norse ský was a cloud. English borrowed it for everything overhead.
mountain>cloud|Old English clūd meant a hill before it meant a cloud.
guest>enemy|English guest and Latin hostis, “enemy”, are the same ancient word.
guest>friend|One Greek word, xenos, was the stranger, the guest and the friend.
child>servant|English knight began as a word for a boy.
servant>child|Slavic words for child and for bound labour have a shared root.
person>man|Latin homo was a person. French homme is a man.
see>know|Greek oida, “I know”, is literally “I have seen”.
take>know|To comprehend, to grasp: Latin and English both know with the hand.
hold>know|To comprehend, to grasp: knowing as holding on.
sleep>die|A cemetery is, in Greek, a sleeping place.
go>die|English says passed away.
fall>die|Soldiers still fall.
stand>dwell|Spanish estar, “to be somewhere”, is Latin stare, “to stand”.
sit>dwell|English resident is from Latin for sitting down.
burn>black|English black comes from an old word for burning.
grow>green|English green and grow are one root.
blood>red|Hungarian vörös, “red”, is built on vér, “blood”.
blood>kin|English says blood relatives, and is not alone.
ash>earth|Dust and ashes, said together until they blur.
bite>bitter|English bitter is what bites.
salt>sweet|Russian sladkij, “sweet”, began as “salted, tasty”.
honey>sweet|Greek and English poets agree, and the everyday word follows.
full>sad|English sad once meant “full, having had enough”.
heart>brave|English courage is built on French cœur, “heart”.
love>friend|English friend is, underneath, “the loving one”.
bone>leg|German Bein was a bone and is now a leg.
leg>foot|Many languages use one word for both and let you guess.
feather>wing|Latin penna was a feather, then a wing.
horn>corner|English corner comes from Latin cornu, “horn”.
snake>worm|Old English wyrm was a serpent, sometimes a dragon.
eye>spring|Hebrew and Arabic both call a spring of water an eye.
door>path|Latin foris, “door”, drifted until it meant “outside”.
sheep>coin|Latin pecunia, “money”, is built on pecu, “herd”.
cow>coin|English fee is a cousin of German Vieh, “cattle”.
word>thing|Hebrew davar is a word and also a thing.
earth>field|The step from land to a piece of land.
water>sea|One word stretched to cover all of it.
water>rain|In much of the world, what falls is just called water.
river>water|Local names for a river wear down into names for what is in it.
song>word|What is sung is what is said.
house>kin|The House of Windsor is not a building.
belly>heart|The seat of feeling moves around the body from language to language.
root>leg|What a thing stands on.
smoke>spirit|Greek thymos, “spirit”, is a cousin of Latin fumus, “smoke”.
night>black|From the hour to the colour.
big>old|German Eltern, “parents”, are simply the older ones, and size and age trade places often.
old>big|A grandfather is the old one, and grand means big.
small>child|The little one.
small>bad|English slight went from small to an insult.
warm>burn|A matter of degree.
hear>know|Said of news, everywhere.
say>word|The deed becomes the thing.
sing>song|The deed becomes the thing.
weep>tear|The deed becomes the thing.
bird>gull|On a coast, the bird is a gull.
fish>whale|German Walfisch, as if it were one.
dog>wolf|Calling the wolf by a safer name is an old habit.
beast>wolf|Calling the wolf by a safer name is an old habit.
beast>bear|English bear is probably “the brown one”: people avoided the real name.
rope>snake|A nickname that stuck.
corner>wall|From the part to the whole.
bed>field|A garden still has beds.`
  .trim().split('\n').map((l) => { const [m, real] = l.split('|'); const [from, to] = m.split('>'); return { from: ci(from), to: ci(to), real }; });

export const COMPOUNDS = `
window=wind+eye|Old Norse vindauga, “wind-eye”, is where English got the word.
tear=eye+water|The Malay for a tear is air mata, “eye water”.
spring=water+eye|Malay mata air, “eye of the water”.
sun=day+eye|Malay matahari, the sun, is “eye of the day”.
flower=day+eye|English daisy is “day’s eye”.
whale=big+fish|What anybody would call it.
seal=sea+dog|Dutch zeehond, German Seehund: “sea dog”.
bear=honey+eat|Russian medved’, the bear, is “honey-eater”. Nobody dared say its name.
iron=sky+stone|The first iron fell. Egyptian called it “metal of the sky”.
iron=star+stone|The first iron people worked came down as meteorites.
glass=ice+stone|Greek krystallos, “crystal”, was first a word for ice.
glass=water+stone|A guess at what it is made of, and a good one.
book=leaf+skin|Leaves, bound in hide.
book=word+house|Old English kept its words in a wordhord, a word-hoard.
mill=bread+stone|Named for the part that does the work.
mill=water+stone|Named for its two halves.
bell=iron+voice|Named for what it has.
bell=iron+tongue|English bells have tongues too.
coin=chief+head|Look at the front of one.
plough=earth+knife|What it is.
plough=field+horn|The first ones were antlers.
chief=bread+hold|English lord is hlāfweard, “loaf-keeper”.
chief=big+man|English still says it.
enemy=not+friend|Latin inimicus, “not-friend”, became enemy.
finger=hand+child|Malay does the same with family: the thumb is ibu jari, “mother of the fingers”.
dawn=day+mouth|The hour the day opens.
dawn=red+sky|Named by people who get up early.
island=water+earth|English island begins with an old word for water.
island=sea+earth|Land with sea around it.
cape=earth+head|Many capes are heads: Beachy Head, Diamond Head.
harbour=boat+house|English boathouse has not travelled as far.
harbour=boat+bed|Where boats sleep.
honey=bee+water|Named by whoever had not tasted it yet.
milk=mother+water|Named from the wrong end of the bowl.
owl=night+bird|English nighthawk is made the same way.
gull=sea+bird|Plain, and accurate.
wolf=forest+dog|A safer name than the real one.
deer=forest+goat|Named by people who kept goats.
worm=earth+snake|English earthworm is this exactly: wyrm was a snake.
month=moon+year|A small year.
smoke=fire+breath|What a fire does.
ash=fire+earth|What a fire leaves.
hearth=fire+bed|Where fire sleeps.
hearth=fire+house|Where fire lives.
forest=tree+house|Where trees live.
kin=house+person|English family once meant everyone under one roof.
guest=door+person|Someone standing in it.
servant=house+child|The step English took with knight, in the other direction.
friend=bread+brother|English companion is “one you share bread with”.
brother=belly+kin|Greek adelphos, “brother”, is “of the same womb”.
language=mouth+word|What the mouth does with them.
dream=sleep+see|What it is.
dream=night+song|What it feels like.
death=long+sleep|The oldest comparison there is.
spirit=wind+person|Heard, not seen.
voice=mouth+wind|What it is.
breath=mouth+wind|What it is.
cloud=sky+smoke|What it looks like.
rain=sky+water|What it is.
rain=cloud+water|What it is.
sky=god+house|Who lives there.
star=night+fire|What it looks like.
star=small+sun|A very good guess.
moon=night+sun|In Ojibwe the moon is dibiki-giizis, “night sun”.
knee=leg+head|What it looks like.
leg=long+bone|What is inside it.
bark=tree+skin|What it is.
root=tree+foot|What it stands on.
leaf=tree+hand|How it moves.
seed=small+egg|What it is.
egg=bird+stone|What it looks like.
feather=bird+hair|Plain, and accurate.
wing=bird+hand|Plain, and nearly anatomy.
skin=blood+wall|What it is for.
bed=sleep+house|Plain.
wall=stone+house|What it is made of.
rope=long+hair|What the first ones were.
knife=stone+tooth|What the first ones were.
net=fish+hand|What it does.
boat=sea+house|For some of them it was.
boat=water+foot|How you walk on it.
door=house+mouth|The Latin idea again, built from parts.
bread=fire+food|How it is made.
food=eat+thing|Japanese tabemono, “food”, is “eat-thing”.
meat=beast+food|What it is.
song=word+bird|What it is like.
thing=hand+word|Whatever you point at.
path=foot+earth|What makes it.
field=bread+earth|What it is for.
god=sky+father|Latin Iuppiter is “sky father”, and so is Sanskrit Dyaus Pitar.
bad=not+good|English ungood never caught on.
sad=heart+cold|Easy to understand in any language.
brave=big+heart|Easy to understand in any language.
sweet=honey+good|A cook’s word.
green=leaf+new|What spring looks like.
red=fire+blood|Twice, to be sure.
black=night+burn|Twice, to be sure.
white=ice+new|Snow, first thing.
weep=eye+rain|Easy to understand in any language.
laugh=mouth+sing|Easy to understand in any language.
walk=foot+go|English legged it.
dwell=house+hold|English still says householder.
fear=heart+fall|Easy to understand in any language.
person=earth+child|Latin homo is kin to humus, “earth”. So, in Hebrew, are Adam and the ground.
child=small+person|Latin pupilla, “little girl”, is the pupil: the tiny person you see in an eye.
grass=earth+hair|What it looks like.
winter=ice+year|A year was a winter you got through.
mountain=big+stone|What it is.
sand=small+stone|What it is.
beast=forest+meat|Named by the hungry.
corner=house+knee|Where a house bends. English knee does this in carpentry.
bowl=hand+wood|What it is.
hair=head+grass|What it looks like.
snake=long+worm|Avoiding the real name.
cow=milk+beast|Plain.
goat=mountain+sheep|Plain.
year=winter+all|All the way round.
sea=big+water|What it is.
river=long+water|What it is.`
  .trim().split('\n').map((l) => { const [m, real] = l.split('|'); const [to, ab] = m.split('='); const [a, b] = ab.split('+'); return { to: ci(to), a: ci(a), b: ci(b), real }; });

export const shiftsTo = new Map(), shiftsFrom = new Map(), compoundsFor = new Map();
for (const s of SHIFTS) {
  if (!shiftsTo.has(s.to)) shiftsTo.set(s.to, []);
  if (!shiftsFrom.has(s.from)) shiftsFrom.set(s.from, []);
  shiftsTo.get(s.to).push(s);
  shiftsFrom.get(s.from).push(s);
}
for (const c of COMPOUNDS) {
  if (!compoundsFor.has(c.to)) compoundsFor.set(c.to, []);
  compoundsFor.get(c.to).push(c);
}

// The three peoples, and the song each one sang to its children.
// [concept, how it reads in translation]; n = noun, np = plural, v = "walks", vb = "sleep!"
export const PEOPLES = [
  {
    id: 0, key: 'elder', name: 'the elder people', short: 'Elder',
    about: 'They were here before anyone counted years. They named the rivers.',
    song: {
      words: [['fire', 'sleep', 'in', 'ash'], ['snake', 'sleep', 'in', 'stone'], ['sun', 'sleep', 'in', 'sea'], ['you', 'sleep', 'in', 'my', 'hand']],
      read: ['The {0:n} {1:v} {2} the {3:n},', 'the {0:n} {1:v} {2} the {3:n},', 'the {0:n} {1:v} {2} the {3:n},', '{0} {1:va} {2} {3} {4:n}.'],
      // scale degree, beats
      tune: [[[0, 1], [2, 1], [3, 1], [2, 1], [0, 2], [-1, 2]], [[0, 1], [2, 1], [3, 1], [2, 1], [0, 2], [-1, 2]], [[2, 1], [4, 1], [5, 1], [4, 1], [2, 2], [3, 2]], [[3, 1], [2, 1], [0, 1], [-1, 1], [0, 4]]],
      scale: 'aeolian', root: 56,
    },
  },
  {
    id: 1, key: 'boat', name: 'the boat people', short: 'Boat',
    about: 'They came ashore in one place, with one language, in the year this map begins.',
    song: {
      words: [['sleep', 'small', 'bird', 'sleep'], ['moon', 'walk', 'on', 'sea'], ['river', 'carry', 'star'], ['stone', 'know', 'my', 'name']],
      read: ['{0:vb}, {1} {2:n}, {3:vb}.', 'The {0:n} {1:v} {2} the {3:n},', 'the {0:n} {1:v} the {2:np},', 'the {0:n} {1:v} {2} {3:n}.'],
      tune: [[[4, 1.5], [5, 0.5], [4, 1], [2, 1], [4, 2]], [[4, 1.5], [5, 0.5], [7, 1], [5, 1], [4, 2]], [[2, 1.5], [3, 0.5], [4, 1], [2, 1], [1, 2]], [[2, 1], [1, 1], [0, 1], [-1, 1], [0, 2]]],
      scale: 'dorian', root: 55,
    },
  },
  {
    id: 2, key: 'late', name: 'the late-comers', short: 'Late',
    about: 'They landed on the far shore long after, and nobody could understand a word they said.',
    song: {
      words: [['who', 'walk', 'in', 'night'], ['not', 'wolf', 'not', 'wind'], ['father', 'come', 'from', 'sea'], ['my', 'boat', 'full', 'star']],
      read: ['{0} {1:v} {2} the {3:n}?', '{0} the {1:n}, {2} the {3:n}.', 'The {0:n} {1:v} {2} the {3:n},', '{0} {1:n} is {2} of {3:np}.'],
      tune: [[[0, 1], [0, 0.5], [1, 0.5], [2, 1], [4, 1], [2, 2]], [[4, 1], [4, 0.5], [3, 0.5], [2, 1], [1, 1], [2, 2]], [[4, 1], [4, 0.5], [5, 0.5], [6, 1], [4, 1], [5, 2]], [[4, 1], [2, 1], [1, 1], [2, 1], [0, 2]]],
      scale: 'mixolydian', root: 55,
    },
  },
];
export const SCALES = { aeolian: [0, 2, 3, 5, 7, 8, 10], dorian: [0, 2, 3, 5, 7, 9, 10], mixolydian: [0, 2, 4, 5, 7, 9, 10] };
