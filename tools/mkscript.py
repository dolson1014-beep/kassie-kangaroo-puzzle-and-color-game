import os
B = '\n\n'
foods = [('apple','apples'),('banana','bananas'),('strawberry','strawberries'),('blueberries','blueberries'),('grapes','grapes'),('orange','oranges'),('watermelon','watermelon'),('pineapple','pineapple'),('pear','pears'),('lemon','lemons'),('kiwi','kiwis'),('avocado','avocados'),('carrot','carrots'),('broccoli','broccoli'),('tomato','tomatoes'),('cucumber','cucumbers'),('lettuce','lettuce'),('corn','corn'),('peas','peas'),('potato','potatoes'),('sweetpotato','sweet potatoes'),('pepper','red peppers'),('mushroom','mushrooms'),('onion','onions'),('milk','milk'),('cheese','cheese'),('yogurt','yogurt'),('eggs','eggs'),('bread','bread'),('tortilla','tortillas'),('pasta','pasta'),('rice','rice'),('oats','oats'),('chicken','chicken'),('fish','fish'),('beans','beans'),('tofu','tofu'),('pb','peanut butter'),('hummus','hummus'),('peach','peaches'),('cherries','cherries'),('mango','mangoes'),('greenbeans','green beans'),('pumpkin','pumpkin'),('butter','butter'),('honey','honey'),('crackers','crackers')]
recipes = ['Fruit Salad','Veggie Pasta','Chicken Veggie Soup','Berry Smoothie','Apple Oatmeal','Bean Tacos','Rainbow Salad','Veggie Omelet','Fish Dinner','Veggie Fried Rice','Yogurt Parfait','Avocado Toast','Pizza Toast','Banana Pancakes','Hummus Wrap','Stuffed Sweet Potato','Mac and Cheese with Peas','Tropical Smoothie','Peanut Butter Toast','Tofu Stir-Fry','Burrito Bowl','Broccoli Cheese Potato','Fruit Kebabs','Fish Tacos','Peach Mango Smoothie','Pumpkin Muffins','Snack Plate','Chicken and Green Beans','Cherry Honey Oatmeal']
general = ["Let's go shopping!","We need...","and...","Bring it to our cart!","Put the food in our cart!","Let's put it in our cart!","Let's put them in our cart!","Tap the cart to shop again!","Pretty flowers!","We got everything! Let's go cook!","This way!","Let's look over here!","We already have that one!","Next, let's find...","Here it is!","Here they are!","Hooray!","Great job!","Yay!","Oops! We don't need that one.","Mmm!","Yum yum!","Delicious!","Nom nom nom!","Yummy!","Mmm, delicious!","Healthy and yummy!","Great cooking!"]
for w in ['in the pot','in the pan','in the blender','in the bowl','in the oven','on the board']: general.append(f"Tap the food to put it {w}!")
general += ["Stir, stir, stir!","Sizzle, sizzle!","Whirr! Blend it up!","Mix, mix, mix!","Let's put it together!","Into the oven! Bake, bake, bake!"]
cap = lambda s: s[0].upper() + s[1:]
blocks = [
 ('market-1', "Kassie's shopping and kitchen lines", general),
 ('market-2', 'Food names, said brightly, like spotting each one', [cap(n) + '!' for _, n in foods]),
 ('market-3', 'Asking the child to find each food', [f'Can you find the {n}?' for _, n in foods]),
 ('market-4', 'Cheering when a food is found', [f'You found the {n}!' for _, n in foods]),
 ('market-5', "Gently saying a food isn't on today's list", [f'Hmm, no {n} today!' for _, n in foods]),
 ('market-6', 'Starting each recipe', [f"Let's make {r}!" for r in recipes]),
 ('market-7', 'Finishing each recipe', [f'Ta-da! {r}!' for r in recipes]),
]
garden = ['Carrot!','Tomato!','Sunflower!','Strawberry!','Peas!','Tulip!','Pumpkin!','Blueberries!','Corn!','Eggplant!','Daisy!','Potato!','Watermelon!','Radish!','Lavender!','Apple!','Orange!']
COLS = ['red','orange','yellow','green','blue','purple','pink','brown','black','white']
collect = []
for w, thing, lines in [
  ('dino', 'egg', ["Welcome to Dino Valley! Let's find the dino eggs!", "We found all the eggs! Roar!", "A baby dino! Hello, little one!", "Look! A flying pterodactyl!"]),
  ('toys', 'top', ["Welcome to the Toy Room! Let's find the spinning tops!", "We found all the tops! Time to play!", "A wind-up mouse! Squeak, squeak!", "Whoosh! A paper airplane!"]),
  ('sky', 'balloon', ["Up in the Rainbow Sky! Let's catch the balloons!", "We caught all the balloons! Hooray!", "A happy little cloud!", "Look! A kite!"])]:
    collect.append((w, lines[:1] + [f"{'An' if c[0] in 'aeiou' else 'A'} {c} {thing}!" for c in COLS] + lines[1:]))
out = []
out.append("""KASSIE KANGAROO: VOICE SCRIPT FOR ELEVENLABS
============================================

WHAT THIS IS
Every line Kassie says in "Kassie at the Market", plus the Garden crop names and the
new Collect worlds at the end.
Right now the Market speaks most lines with the device's built-in robot voice. Once these
recordings are in, every line uses your ElevenLabs voice. The four Market clips you already
have, Kassie's hello, "shop again", going to sleep and waking up, stay as they are.

SETTINGS: Text to Speech
- Voice: the same Kassie voice you used for "Hi! I'm Kassie!" in the other games.
- Model: Eleven Multilingual v2 or Eleven v3, either works.
- Stability ~50%, Similarity ~75%, Style ~25%, Speaker boost on, Speed ~0.95.
- Keep the same voice and settings for every block so the lines match each other.

DELIVERY
Kassie is a cheerful, warm young kangaroo talking to a 2-to-4-year-old: bright and
sing-song, smiling, a little slower than normal, very clear words. Excited but never
shouty. "Hmm, no ... today!" lines are gentle and playful, never disappointed.

HOW TO MAKE THE FILES
1. Each BLOCK below is ONE generation. Paste everything between the dashed lines, as is,
   with the blank line between each line. The blank lines make Kassie pause between lines
   so I can cut the take into separate clips.
2. Download each result as MP3 and name it exactly as shown, e.g. market-1.mp3.
3. Upload all the files here. I'll cut them up, check every clip, and put them in the game.
4. If a take comes out wrong, with a line skipped, doubled or mumbled, just regenerate that block.
   If a long block keeps misbehaving, split it in two and name them market-3a.mp3 and market-3b.mp3.

""")
for i, (name, title, lines) in enumerate(blocks, 1):
    out.append(f"\nBLOCK {i} of {len(blocks)}: {title}, {len(lines)} lines: save as {name}.mp3\n" + '-' * 60 + '\n')
    out.append(B.join(lines) + '\n' + '-' * 60 + '\n')
out.append(f"""

KASSIE IN THE GARDEN: CROP NAMES
================================
The Garden now says the crop's name, "Carrot!", whenever that recording is in the game, and
falls back to the colour, "Orange!", only when it isn't. Upload the files you already made,
named after the crop: carrot.mp3, tomato.mp3 ... orange.mp3, plus the three new crops:
watermelon, radish and lavender. If it's easier to redo them all in one go, use this block
Save it as garden-1.mp3
""" + '-' * 60 + '\n' + B.join(garden) + '\n' + '-' * 60 + '\n')
out.append('''

KASSIE COLLECTS: THE THREE NEW WORLDS, OPTIONAL
================================================
Dino Valley, the Toy Room and Rainbow Sky are new. Until these are recorded, Kassie uses her
"Hi!" and colour clips there, so these are nice-to-have. One block per world:
''')
for i, (w, lines) in enumerate(collect, 1):
    out.append(f"\nBLOCK {i} of 3: {w}, {len(lines)} lines: save as collect-{w}.mp3\n" + '-' * 60 + '\n' + B.join(lines) + '\n' + '-' * 60 + '\n')
open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'docs', 'kassie-elevenlabs-voice-script.txt'), 'w').write(''.join(out))
for name, _, lines in blocks: print(name, len(lines), len(B.join(lines)), 'chars')
print('garden', len(garden))
