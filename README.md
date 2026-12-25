# 靈廟求籤

目前分支為入場畫面審稿版。用滑鼠或手指掃過香煙，或以 Tab 選取「撥動香煙」後按 Enter 或空白鍵。尚未開放抽籤與解籤。不收集問題，無遠端字型、追蹤或 API 金鑰。

## 執行

在根目錄執行 `python3 -m http.server 3000`，開啟 http://localhost:3000/ 。也能將本目錄直接當作 GitHub Pages 的靜態根目錄，無須 npm 或建置。使用 ES modules，請以 HTTP 開啟。

## 畫面與效能

- scene.js 使用 Three.js 建模，兩盞方向光、反射環境與桌面接觸陰影。固定鏡位的立體場景只渲染一次，與煙的半浮點染料紋理一起合成。
- fluid.js 在 WebGL2 用雙緩衝進行半拉格朗日平流、渦度侷限、散度計算、Jacobi 壓力迭代與梯度相減。速度場 128²，染料 512²，壓力迭代 16 次。持續兩秒低於 40 fps 時改為 256² 和 8 次，再持續兩秒關閉煙的光暈。
- 分頁隱藏時停止，閒置 10 秒後降頻。減少動態效果或不支援半浮點渲染時顯示同場景靜態快照，隱藏撥煙控制。這個階段尚未驗證 iPhone 13 Safari 的幀率。
- lots.json 依原版陣列順序暫編 1 到 5 號。原始五支籤未附文獻出處，保留原文與「待確認」，編號也待確認。

## 來源與授權

- [Three.js r170 / 0.170.0](https://github.com/mrdoob/three.js/tree/r170)，MIT，授權全文見 vendor/LICENSE。vendor/three.module.min.js 為該版發行檔。
- 流體依 Jos Stam 1999 年論文 [Stable Fluids](https://doi.org/10.1145/311535.311548) 的數值方法自行撰寫，未移植第三方流體程式。場景模型、程序材質、供桌與煙均為本專案製作。entry.webp 由本場景靜態渲染取得。
- 籤詩、籤等、標題與白話解釋來自本 repo 原始 index.html 的 ORACLE_DATA，未另加籤詩。

傳統文化與娛樂體驗，不作為醫療、投資、法律或人生重大決定的依據

## 審稿截圖

[手機 390 × 844](docs/entry-390x844.png) · [桌機 1885 × 940](docs/entry-1885x940.png)
