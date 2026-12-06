# Mock media

| File | What it is |
| --- | --- |
| `sample.mp4` | Bright balloon sample video (4 MB), used by automated tests |
| `salamander.mp4` | First 30 s of `ensantina.mp4` (816×720, 23.976 fps, no audio) |
| `salamander-thumbnail.jpg` | First frame of `salamander.mp4` |
| `salamander-result.csv` | Real JAR output for `salamander.mp4` with target color `420500`, threshold `60` (720 rows, no header) |
| `two-objects-result.csv` | Two-color result (`seconds,id,x,y`) for `sample.mp4`: the JAR run with red `a92b1d` (object 1) and blue `7ea6ce` (object 2), threshold `50`, merged (550 rows, no header) |

Re-create the salamander files from the backend repo's `processor/` folder:

```bash
ffmpeg -ss 0 -i sampleInput/ensantina.mp4 -t 30 -an -c:v libx264 -crf 28 -preset slow -movflags +faststart salamander.mp4
java -jar target/videoprocessor.jar salamander.mp4 salamander-result.csv 420500 60
```
