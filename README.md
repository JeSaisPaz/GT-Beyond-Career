# The art of GT Beyond Career

All pictures of [GT Beyond Career](https://github.com/JeSaisPaz/GT-Beyond-Career) 0.3.0, sorted into folders. This branch holds only the art; the mod itself is on the branch `fix/lost-prizes-and-per-car-tuning`.

```sh
git clone --depth 1 --single-branch -b art https://github.com/JeSaisPaz/GT-Beyond-Career.git gt-beyond-career-art
```

`img/index.csv` lists every picture with its size and whether it is transparent.

| Folder | What | Size | Count |
|---|---|---|---|
| `img/cards` | The event cards, `<event>.png`. The English words are part of the picture. `cards.json` holds the rules written on them | 1080x480 | 149 |
| `img/photos` | The photo of each event, without words: `photo_<event>.png` | 448x208 | 149 |
| `img/tracks` | Outlines of the courses: `track_<course>.png` | 138x99 | 44 |
| `img/halls` | The still lifes on the map: `hall_<hall>.png` | various | 13 |
| `img/halls/large` | The same still lifes, large and transparent | 1280x1088 | 13 |
| `img/map` | `map.png` is the one in the mod, without the still lifes. `map_dark.png` and `map_light.png` are whole pictures with them; the `.places.json` files say where each one stands | 1920x1088 | 3 |
| `img/tiles` | The four tiles of the main menu | 1280x1088 | 4 |
| `img/trophies` | Trophies and small cups | various | 6 |
| `img/pages` | Backgrounds and buttons of the pages, without words | various | 15 |
| `img/icons` | Small icons and the mod's icon. `icon_oil` and `icon_nos` are not used by the mod | various | 8 |
| `img/cars` | Cars seen from the front, transparent: `<carId>.png` | 1600 wide | 56 |
| `img/cars/colours` | One Mazda MX-5 in six colours | 1600x1064 | 6 |
| `img/designs` | How the pages should look, and two sheets of them in the game. For looking at, not for building in | various | 11 |

## Using it

- File names are those the mod uses in its `pictures/` folder. The mod already has every picture it needs there, so nothing has to be copied to build it.
- Do not put this `img` folder inside the mod's folder. `gtmod pack` packs every folder, and the mod would come close to the limit of 256 MB.
- The game's screen is 480x272. Pictures are drawn at two to four times the size they are shown at.

## Licence

MITNC-1.0, see [LICENSE.txt](LICENSE.txt).
