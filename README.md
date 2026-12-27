# 3D UX/UI: a free Claude skill that lets you design your website in 3D

You paste your website's link. Claude reads it, works out who visits and what they came for, and opens a design space on your computer: a 3D world where every page of your site is a place.

You walk through it as one of your visitors. You move things, change the light, describe a completely different world. And when you like it, you press approve, and Claude builds the real website from it.

Made by Jad at [AI Tooltip](https://aitooltip.com).

## What it does

| Step | What happens | You |
|---|---|---|
| 1. Understand | It reads the whole site: the visitors, the main action, every page and link, the brand, and the world of your topic. | Paste the link. |
| 2. Journey | It groups your pages into 4 to 8 stops and plans a route for each kind of visitor. | Nothing. |
| 3. Worlds | It looks at your site's own photos, colors and type, and makes three 3D worlds that fit your topic and look like your brand: calm for a calm brand, loud for a loud one. They appear one by one. | Look around while it works. |
| 4. Your turn | You pick one, move, turn and resize anything, change light and colors, walk each journey, design how it scrolls, describe your own world, or send a note. | This is the fun part. |
| 5. Website | You press **Approve this design**. It builds the website from that exact world: scrolling moves you through it, with your real text and links, a phone version, and a version without 3D. | Open it. |

Your original website is never changed.

## Install

You need [Node](https://nodejs.org) on your computer. Nothing else gets installed.

### The easy way: paste the link

Open an empty folder in Claude Code (or Codex, in the ChatGPT app) and send:

> Install the skill from https://github.com/AiTooltip/3d-ux-ui into this project.

Then start a new session so the skill loads, and type:

```
/3d-ux-ui https://your-website.com
```

### Or install it yourself

1. Download [3d-ux-ui.zip](https://github.com/AiTooltip/3d-ux-ui/raw/main/3d-ux-ui.zip) and unzip it, or clone this repo.
2. Put the `3d-ux-ui` folder inside your project folder.
3. In your project folder, run:

   ```bash
   mkdir -p .claude/skills && cp -R 3d-ux-ui .claude/skills/
   ```

   In Codex, use this instead:

   ```bash
   mkdir -p .agents/skills && cp -R 3d-ux-ui .agents/skills/
   ```

4. Start a new session so the skill loads, then type `/3d-ux-ui` and the link.

In Codex, start with `Use the 3d-ux-ui skill on https://your-website.com`. It asks for permission to open the local page and read the website. Say yes, or nothing can load.

## Things to try in the design space

- **Describe another world:** `A mountain trail at dusk. The main action is a cabin near the top with its lights on.`
- **A note on a place:** `Make this a lighthouse`
- **A note on the world:** `Make it realistic and much more detailed`
- **Journeys → Walk this journey:** see your site the way one visitor does. You notice things you never see on a flat page.

- **Scroll → Scroll through it:** the same scroll your website will have. Change how far people scroll, how long they stay and how smooth it feels while you're moving. Drag the timeline to change the pacing, drag an orange ball to fly around, over or through something, and press **Phone view** to try it on a phone.

Have your own 3D models? Put the `.glb` files in a folder called `models` before you approve.

## When 3D is a good idea

It shines when people come to explore: a product with a story, a portfolio, an event, a restaurant, a landing page. It's the wrong choice when people come back every day for a quick task, or for thousands of listings.

## A note on other people's websites

Redesigning a site you don't own is fine for learning and practice. Don't publish it: it uses that brand's name, logo, photos and text.

## License

MIT. See [LICENSE](LICENSE). It includes [three.js](https://threejs.org), also MIT (see `3d-ux-ui/blueprint/vendor/THREE-LICENSE.txt`).
