---
name: 3d-ux-ui
description: Turn any website into a 3D design space, then into a real 3D website. It reads the site, works out who visits and what they came for, and opens a page on the person's computer with three 3D worlds made from what the site is about. They walk each visitor's journey, move and change everything by hand, design how it scrolls, describe more worlds, send notes, and approve one. Then it builds the website from that exact world, with the real text and links, a phone version and a version without 3D. Works from a URL or from a site's code in this folder. Use when the user says "3d ux ui", "3D UX/UI", "3d design space", "design my website in 3D", "3D blueprint", "plan my website in 3D", "turn this website into a 3D world", or invokes /3d-ux-ui.
license: MIT. Complete terms in LICENSE.txt
metadata:
  author: Jad (AI Tooltip)
  version: "1.2"
---

# 3D UX/UI

The user gives you a website. You work out the visitors, the goal and the journey. They design the world: pick it, change it with their hands, walk through it as a visitor, approve it. Then you build the website from exactly what they approved.

`/3d-ux-ui https://example.com` is all they have to type. They may add a direction ("outdoors", "calm and premium") or the main action ("the goal is booking a table"). Theirs win over yours.

**Names to use with the user:** Understand → Journey → Worlds → Your turn → Website.

## Keep it easy

Most people using this aren't developers.

- Short messages, plain words. "The button people came for", not "the primary CTA".
- Don't ask what you can work out. The only time you wait is step 5, when they design.
- At the start, say in two lines what will happen, and that the first world takes a while and shows up on its own.
- Never tell them to run a command that you can run.

## What's in this skill's folder

- `blueprint/`: the design space. A small local page, no installs, needs only Node. **Its `README.md` is the guide for everything you write in steps 3 to 5. Read it first.**
- `site-kit/`: the start of the website, used in step 6.

Both stay as they are. You work on copies in the user's project folder.

If the project already has a `blueprint` folder with a `blueprint.json`, continue from where it is: don't copy over it and don't start again. If the user wants a second website, use a new folder.

## If you're not Claude Code (Codex, ChatGPT or another agent)

- Start the design space with your own name, so its buttons are right: `node blueprint/server.js 5210 ChatGPT`.
- **Permissions.** The local pages and reading the website need network access, which your sandbox may block (`EPERM`, or `curl` that can't connect). Ask for it on the first command, in plain words, with a rule that can be reused, so the user isn't asked every time. Keep commands plain (no pipes or variables), so the rule matches. Keep the servers running for the whole session.
- **Listening.** If a finished background command can't wake you up, don't end your turn in step 5. Run `curl -s 'localhost:5210/api/wait?s=50'` in the foreground, and again each time it answers `nothing yet`. Nothing gets lost in between: messages wait for you. After about 20 minutes of silence, stop and tell the user: "Write 'check' here when you've sent something or approved."

## Step 1: Open the design space

1. Copy this skill's `blueprint` folder into the project folder.
2. Start `node blueprint/server.js` in the background. If it says the port is taken, use the port it suggests, and use that port in every address below. (`add.mjs` doesn't need it: it writes to the file directly.)
3. Open `http://localhost:5210` in the user's browser, and ask them to keep that page open and in view. The worlds appear there, and the page takes the pictures you need.

If `node` is missing, say so, link https://nodejs.org, and wait.

## Step 2: Understand the website

Read the sitemap and every page you can reach. On a big site, read each kind of page and list the rest. Look at the images too: menus, prices and opening hours are often inside them. If the site's code is in this folder, read that.

Write `analysis.md`, one page:

- What the site is about and for, in one sentence.
- The 2 to 4 kinds of visitors, and the question each one arrives with.
- The main action the business wants, and where people get lost on the way today.
- Every page, form and link that can't get lost.
- **The brand** (see below).
- **The world of this topic:** its real places, tools, materials, rituals, sounds and words. Be specific to this business. This is what the worlds are made of.

**The brand: look at it, don't only read it.** Colors from a stylesheet say nothing about how a brand feels. Text from a page says nothing about it either. Run `node blueprint/brand.mjs https://the-site.com https://the-site.com/another-page`, which downloads the site's main photos, and **open every picture**. If you can control a browser, also take a screenshot of the homepage: it shows the type and the empty space. Then write down:

- **Feel:** three words a designer would use, and what this brand would never do. Look at how much is empty, how heavy the type is, how many colors you see at once, and how the products are lit.
- **Energy:** `quiet` (a lot of empty space, few colors, thin or small type: most premium, tech, health, beauty, architecture and fashion brands), `balanced`, or `lively` (many colors, thick type, humor: food, kids, games, events).
- **Colors by amount:** what covers most of the page, what comes second, what appears only in small spots. The accent color is almost never the biggest.
- **Materials and light** in their photos.

Keep the 2 or 3 pictures that show the brand best in `blueprint/assets/` and delete the others. They go in `site.brand.images`, and every check shows your world next to them.

Never invent content. If you can't read something (a login, a blocked page), say what you couldn't see.

## Step 3: Plan the journey

Group the pages into 4 to 8 stops. Each stop answers one visitor question and has one action. All visitors start at the same stop, then take their own route. A store with hundreds of products gets one stop per group, never one per product.

Write `site.mjs` and add it with `add.mjs`.

## Step 4: Make 3 worlds

**The topic decides what is in the world. The brand decides how it looks.** The same ring, lamp or chair can be a toy or a luxury object. Someone who knows the brand should recognize it with the logo covered.

- **Quiet:** like a photo from their own campaign. One idea, one color family, 3 or 4 materials, `light: 'soft'`, a `plain` ground and `colors.sky` in the brand's main background color, `lettering` instead of signs, real proportions, thin edges. Few objects, very well made. Empty space is part of the design, so don't fill it. No cartoon or storybook things (lighthouses, boats with flags, giant toys), no decoration that isn't needed, no thick colored signs.
- **Balanced:** a real, well-designed place. Calm surfaces, and one or two moments with color.
- **Lively:** full, colorful and funny is right here. Signs, lamps, things people left behind.

All three worlds come from the topic, and each one is a different kind of idea:

1. **The place:** where this business really happens, at its best.
2. **The story:** where its product comes from, how it's made, or the moment people use it.
3. **The big idea:** what the product does, turned into one strong picture. Surprising, but you get it in one second. For a lively brand it can be a joke or a toy landscape. For a quiet brand it's closer to a sculpture or a stage: one shape, one light, one gesture.

For every world:

- Each stop is an object from that world whose shape and use already say what the stop is for. If the labels were gone, people would still guess. No floating shapes, no generic buildings with signs on them.
- The main action is the object you notice first.
- The three have different layouts, light and time of day. Not the same room in new colors.
- **Set how it scrolls** (`scroll`, and `trips` for the way of the camera). It's part of the feel: a quiet brand glides and gives people time (`smooth` around .5, longer pauses), a lively one is quick and direct. Give the stop with the most to read a longer pause. One special way between two stops, such as through the product, is worth more than five.
- Realistic: real materials, real proportions, the site's real words and photos. Detail goes into the objects that matter first. How much is around them depends on the brand's energy.

**Make and add them one at a time,** so the user can walk around in the first while you make the next. After each one, run `curl -s 'localhost:5210/api/look?world=ID'`, **open the picture and really look**. The top row is the brand itself.

**First question, before anything else: could the brand publish this picture on its own homepage tomorrow?** Compare the color, the light, the type and the amount of empty space with the top row. Name the thing that fits least and fix it. If the answer is still no after two fixes, the idea is wrong for this brand: start over with another one instead of repainting it.

The first version always has mistakes that only the picture shows. Fix it until:

- the main action is visible from the first view
- at every stop the object fills the view, nothing stands in front of it, and the words on it are readable
- there are no floating or sunken objects, forgotten corners (empty on purpose is fine), or things going through each other
- the list of problems is empty, and so is "Look at" from `add.mjs`

## Step 5: Your turn

First start listening (`/api/wait`, in the background). Then tell the user, in one short message:

- One line per world: what it is, and why it fits this brand.
- What they can do: pick a world, move, lift, turn and resize anything, change the light and colors, describe their own world, or write a note.
- "Before you approve, open Journeys and walk it as each visitor. That's where you see what doesn't work."
- "In Scroll you decide how it moves. Press Scroll through it, then change the length, the pauses and the smoothness while you scroll. Drag the edges in the timeline, drag an orange ball to change the way of the camera, and press Phone view to try it on a phone."
- "When you like it, press Approve this design, and I'll build the website from it."
- If 3D is a poor fit for this site (people come daily for a quick task, or it's thousands of listings), say so in one honest line and suggest where it does fit.

Then wait for messages, and **start listening again after every one:**

- **A new world:** make it with the same care as the first three, next to the others. Add it with `--done NOTE_ID "One sentence about it"`.
- **A note:** change only what they asked for. Keep everything they moved. Add it with `--replace --done NOTE_ID "What changed"`. Without `--done` the page keeps saying you're still working on it.
- **Approved:** go to step 6. If the message lists open checks, say in one line what they are, and build anyway unless one hides the main action.

If they type in the chat that they approved or sent something, read `blueprint.json`: it's saved there even when you weren't listening.

## Step 6: Build the website

Say that you're building it now, and that the design space stays open. Then run this in the project folder:

```bash
node "<this skill's folder>/site-kit/make.mjs"
```

It makes a `site` folder where these already work: the approved world with its positions, views, light and colors, the scroll and the camera exactly as they were designed, panels attached to their objects, clicking objects, the menu, a link for each stop, the keyboard, less motion for people who ask for it, a lighter phone version, and a plain page without 3D. Don't rebuild those. Start `node site/server.js` in the background and open it for the user.

**Now make it a real website.** This is your part:

- **The content.** Every `TODO` in `site/index.html`: replace it with the real text of those pages, as real HTML. Everything from `analysis.md` that can't get lost has a place. Keep a panel short enough to fit without scrolling: the essentials, then links to the real pages. For long lists use tabs or a `details` block.
- **Links and forms.** Links go to the real pages. Forms keep their fields. When the site belongs to the user, connect forms to where they go today, or say that they still need connecting. When it doesn't, a form sends nothing and says so.
- **The logo, title and description** in the head and header.
- **The same feel in the panels.** Change `site/style.css` so the type, buttons, corners and spacing look like the brand's own site. For a quiet brand: light type, few lines, a lot of room.
- **Objects that open things.** When a sign, book, card or screen in the world stands for a link, put `data-part="the title written on it"` on that link in the panel. Clicking the object then opens it.
- **Something that moves at each important stop,** in `site/extras.js`: a lid that opens, a drawer that slides out, a page that lifts when you arrive. One good movement for each, made from the object's own parts. The examples are in the file.
- **3D models:** if there are `.glb` files in a `models` folder, use them as finished objects through `extras.js`. (`make.mjs` copies that folder. Models that come later go in `site/models`.) Never download models from the internet.
- **Detail.** Where an object still looks simple up close, add to it in the world's file: `add.mjs worlds/NAME.mjs --replace`, then `make.mjs --world` brings it over. Only add detail. The positions, views, light, colors and scroll are what the user approved.
- **The scroll** comes from `site/blueprint.json` (`scroll`, `places.ID.scroll`, `trips`). Don't change it in `main.js` or `style.css`. The user can change it in the design space and approve again, then `make.mjs --world` brings it over. If they changed the order, put the sections in `index.html` in the order it prints.

Where a panel covers its object or an object is cropped, change `data-side` (`left`, `right`, `low`) or `data-wide` (bigger shows more around it) on that section.

## Step 7: Check it

1. **Look.** `curl -s localhost:5220/api/look` with the site open and in view, then `curl -s 'localhost:5220/api/look?phone=1'` with `http://localhost:5220/phone.html` open. Each one saves a picture of every stop, measures the scrolling, and lists problems. Open the pictures and really look. Compare them with the blueprint's picture of the same world. The first one also makes the pictures for the page without 3D.
2. **Use it as each visitor.** Can they find what they came for? How many clicks to the main action? If you can control a browser, really click the objects, buttons, tabs and forms, and use the keyboard. If you can't, say that you didn't.
3. **The page without 3D:** `http://localhost:5220/?simple`. Same content, same main action.
4. **Nothing lost.** Go through `analysis.md`. `pagesWithoutALink` in the report shows pages that nothing points to.

Fix what you find and check again. A site that looks finished can still have clicks that do nothing, so don't skip the clicking. Don't hide a problem you couldn't fix.

## When it's done

Reply with only:

1. The link, and the command to start it again: `node site/server.js`.
2. Three lines: the world, and how each visitor reaches what they came for.
3. A short table: pages kept, clicks to the main action, scrolling speed, phone, without 3D.
4. Anything you couldn't fix or didn't test.

`site` is a normal folder of files. It can go on any static hosting as it is (`server.js`, `check.js`, `phone.html` and `looks` aren't needed there). Never put it online yourself unless the user asks.

## Other people's websites

Redesigning a site that isn't theirs is fine for learning and practice. Say once that it's a practice version: keep it on this computer, because it uses that brand's name, logo, photos and text.
