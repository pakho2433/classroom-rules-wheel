# Quiet Pals

A bilingual classroom noise monitor designed for a projector. Fish swim in a tank, woodland animals walk and hop, and grassland animals roam. The three habitats share one class total and countdown.

## In class

1. Open the site in a browser tab, choose a habitat, then click **Start listening** and allow microphone access.
2. Open **Settings** while the room is quiet. Set the noise limit slightly above the bars you see during ordinary quiet work. The scale is relative to the device, so a score of 45 has no physical dB SPL meaning. The timer waits while settings are open.
3. The class starts with three animals. Each 60 seconds of quiet adds one. Brief sounds pause the timer. A continuous stretch over the limit for 3 seconds removes one animal and clears progress on the next minute. Teachers can choose 1, 3, 5 or 10 seconds. One continuous noise only costs one animal. Two quiet seconds enable the next deduction. The count never falls below zero.
4. Pause before giving instructions. Pausing, hiding the tab or leaving the page releases the microphone. Resume when ready. A fresh page starts a new session. Use **Settings → Reset class** between classes.
5. The demo uses a separate timer at 10× speed. Exiting the demo restores the class total and progress. A live session resumes only on request.

The 27 animal designs repeat after the ninth animal in each habitat. The habitat, language, noise limit and delay are saved locally when browser storage is available. The animal count and timer stay in memory. Audio passes from the microphone to a Web Audio analyser on the device. The app has no recording, audio playback, remote font, analytics or audio upload.

## 中文操作

按右上角齒輪，將 Language 設為「繁體中文」。選擇魚缸、森林或草原，按「開始收音」並允許使用咪高峰。請在課室安靜時打開「設定」，把音量上限調至略高於平常的背景聲。講解時可按「暫停」，讓學生開始獨立工作時再按「繼續」。

每安靜一分鐘便有一隻動物加入。音量連續超標三秒會有一隻離開，倒數亦會重新開始。短暫聲響只會暫停倒數。切換場景會保留進度。毋須使用咪高峰亦可在「設定」內試用十倍速示範。

## Run and check

Serve the contents of `dist/` on HTTPS or localhost. There are no build steps or runtime package dependencies. From the repository root, use a recent Node.js version for the tests.

```sh
python3 -m http.server 8080 --directory dist
node --test tests/*.cjs
```

Open http://localhost:8080/ on that computer. Embedded browsers may disallow microphones. If so, use a standard browser tab. The app respects the system setting for reduced motion.

The bundled Nunito font is distributed under the SIL Open Font License in `dist/type/OFL.txt`. The illustrated scene art and movement frames were generated for this project.
