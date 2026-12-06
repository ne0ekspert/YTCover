# YTCover

YTCover covers suggested video cards on the YouTube Home feed and beside the video on watch pages.

- Titles and uploader names show half-width blocks for Latin and Cyrillic letters and full-width blocks for CJK letters. Full-width Latin and half-width kana and Hangul follow their encoded widths.
- Punctuation, brackets, slashes, digits, spaces, emoji, and letters from other scripts remain visible.
- Thumbnail images are replaced by two 1 CSS pixel diagonal lines on a transparent background. The cards remain clickable.

## Sample

![YouTube Home with garbled video titles and uploader names, and transparent thumbnails marked with an X](docs/sample.png)

## Install in Chrome

1. Open `chrome://extensions` and enable **Developer mode**.
2. Select **Load unpacked** and choose this folder.
3. Open or refresh `https://www.youtube.com/`.

## Enable or disable YTCover

Click **YTCover** in the Chrome toolbar or in Chrome’s Extensions menu to open the popup. Turn **Enable covering** off to pause all covers. Turn it back on to resume with your saved choices. You can adjust the individual switches while paused.

The master switch and all three covers are on by default. If you used the original single switch, its setting is used until you change each individual switch. Changes apply to open YouTube tabs and are saved in the current Chrome profile.

**Title style** and **Uploader style** can each use **Blocks** or an encoding that reads the selected letters' UTF-8 bytes as garbled text. Your previous text style applies to both until you change them individually. **UTF-16LE** also garbles basic Latin letters. The legacy encodings leave plain ASCII letters intact.

## License

YTCover is licensed under the GNU General Public License, version 3 only (`GPL-3.0-only`). See [LICENSE](LICENSE) for the full text.
