# cc-themes-gallery

**A visual theme picker for the Claude Code desktop app.** Browse 600+ themes with real previews, click one, and the whole app changes. You can also ask Claude to design a theme for you and it shows up in your own section of the gallery.

[![cc-themes-gallery trailer: 600+ themes for Claude Code, from animated scenes to color themes](docs/demo.gif)](https://github.com/davidebergamin/cc-themes-gallery/releases/download/v1.0.0/demo.mp4)

*Click the animation for the full trailer, with sound.*

![Some of the themes in the gallery: animated scenes on top, color themes below](docs/gallery.png)

## Why I made this

The Claude Code desktop app can wear custom themes now: new colors, an animated scene behind the chat, frosted panels. The catch is how you get them.

- In the terminal, `/theme` picks a color scheme by name. It only recolors the terminal, and you don't see the desktop app at all.
- On the desktop, themes come from mods. Each theme pack is its own plugin with its own command, and you choose by typing a name and hoping it looks the way you imagined.
- Making your own means writing code or describing colors to Claude blind.

So I wanted one place where I could *see* the themes first. Scroll, look, click, done.

## What you get

- **A Theme Gallery pane** right next to your chat, with a big preview of the theme you're wearing.
- **600+ themes in one place:**
  - 20 animated scenes from Anthropic's own theme examples (koi pond, night reef, aurora, snowy pines, departure board…)
  - Catppuccin, Dracula, Nord, Tokyo Night, Gruvbox, Rosé Pine, Kanagawa, Everforest, Solarized and hundreds more from the Base16/Base24, ccthemes, White-label and Claude Skins collections
- **Previews that tell themes apart.** Scenes show a small picture of the real scene. Color themes show their actual background, text, buttons and a strip of syntax colors.
- **One click to apply.** It's saved, so new chats start in the same theme.
- **Search and filters:** type a name, pick Light or Dark, or narrow by collection. Themes come in pages of 8, so the pane stays fast.
- **My themes.** Ask Claude something like *"make me a calm sunset theme for Claude Code"*. Claude designs it (colors, and an animated backdrop if you want one), saves it into **My themes** and applies it. Make as many as you like, switch between them, delete the ones you don't want.

## Install

The plugin installs straight from this GitHub repository. It isn't in the official Claude plugin directory.

In a Claude Code terminal session:

```
/plugin install cc-themes-gallery --marketplace davidebergamin/cc-themes-gallery
```

Claude Code asks whether to add this repository as a plugin source: answer `y`, then press Enter to install it for your user.

From a shell:

```
claude plugin install cc-themes-gallery --marketplace davidebergamin/cc-themes-gallery
```

Then open the Claude Code desktop app and type `/themes`.

## Use it

| Do this | To |
|---|---|
| `/themes` | open the gallery |
| click a theme's name | apply it |
| `/themes next`, `/themes prev`, `/themes random` | flip through themes without opening the pane |
| `/themes dracula` | jump to a theme by name |
| ask Claude for a theme | create one in **My themes** |

Themes show in the **Claude Code desktop app** (Code tab) and the mobile app. The terminal can't draw colors and backdrops this way, so there the plugin only answers its commands.

## How it works

It's a Claude Code mod: a small TypeScript module that runs inside Claude Code.

- Each theme becomes one call to Claude Code's theme API with the app's colors, a backdrop and the glass settings for the panels.
- Color palettes only define a handful of colors, so the plugin builds the full set the desktop needs from them: page and card surfaces, readable text, accent and status colors. Before a theme is offered, it checks that the text stays readable. Palettes that are too low in contrast get their surfaces nudged until they pass.
- Anthropic's scenes are full SVG drawings, too heavy to send once per card, so each card shows a 64×40 mosaic of the scene's first frame.
- **My themes** are made through a tool the plugin gives Claude, `save_theme`. The plugin checks what Claude sends (valid colors, enough contrast, a backdrop that is pure vector with no scripts, images or links) before saving it.

What each hook does:

| Hook | What it does |
|---|---|
| `session.start` | registers `/themes` and the `save_theme` tool, and re-applies the theme you picked last |
| `command.run` (`/themes` only) | opens the gallery, or switches theme by name, `next`, `prev` or `random` |
| `tool.run` (`save_theme` only) | checks and saves a theme Claude made, then applies it. It never touches any other tool |
| `ui.render` (its own pane and the backdrop) | draws the gallery and the theme's scene. It passes every other component through unchanged |

The plugin makes no permission decisions and changes no settings.

Everything stays on your machine. The plugin makes no network requests. It stores your chosen theme and your own themes in Claude Code's local plugin storage.

## Good to know

- Click the theme's **name** under its preview. Plugin panes can't make an image clickable yet, so the button is the target.
- Anthropic's interactive shader scenes (the ones that react to your pointer) aren't included. If you want those, install Anthropic's `theme-examples` plugin.
- One theme wins at a time. If another theme plugin sets a theme too, the last one to run is what you see.

## Credits

Scenes from Anthropic's [theme-examples](https://github.com/anthropics/claude-plugins-official) (Apache-2.0). Palettes from [livlign/ccthemes](https://github.com/livlign/ccthemes), [jakubkrzysztofsikora/claude-theme](https://github.com/jakubkrzysztofsikora/claude-theme), [basicScandal/claude-skins](https://github.com/basicScandal/claude-skins) and [tinted-theming/schemes](https://github.com/tinted-theming/schemes) (MIT). Details in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

## License

MIT for the plugin's own code. Bundled third-party work keeps its own license.
