# depth-reels

[English](README.md)

Biến ảnh và cảnh quay thực tế thành video dọc 9:16 phong cách điện ảnh, bằng TypeScript + Remotion + WebGL2. Bạn đưa tư liệu (du lịch, ẩm thực, bất động sản, sản phẩm, sự kiện), còn chuyển động máy, màu, tiêu đề và cắt cảnh do mã nguồn lo. Ảnh tĩnh có chuyển động máy quay 3D theo chiều sâu.

> **Chưa có cảnh quay, chỉ có ý tưởng hoặc kịch bản?** Hãy dùng dự án anh em [script-reels](https://github.com/jackynote/script-reels), dựng video có lời dẫn hoàn toàn bằng code.

<p align="center"><a href="docs/demo.mp4?raw=true"><img src="docs/preview.webp" width="300" alt="Xem trước phim mẫu"></a></p>

[Tải phim mẫu đầy đủ có tiếng (MP4, 42 giây, 9 MB)](docs/demo.mp4?raw=true), render bằng mã nguồn này và nén còn 720p.

Phim mẫu đi kèm giới thiệu Đà Nẵng – Hội An, dài 41,6 giây.

## Cần có
Node 20 trở lên, FFmpeg (`brew install ffmpeg`). Ảnh HEIC từ điện thoại cần FFmpeg 7.1 trở lên.

## Chạy
Tải các ảnh và clip trong bảng [Sample media](README.md#sample-media) vào `assets/da-nang-sample/` trước, rồi chạy:

```bash
npm install
npm run assets -- da-nang-sample   # tìm ảnh/clip gốc theo mã, đo chiều sâu, tách lớp, cắt clip
npm run music                      # tạo public/music.wav
npm run studio                     # xem trước và chỉnh trực tiếp
npm run render -- da-nang-sample   # xuất out/da-nang-sample.mp4
```
Muốn đọc ảnh/clip từ thư mục khác thì thêm vào cuối: `npm run assets -- da-nang-sample ~/Downloads`.
Ảnh trong phim mẫu dùng hiệu ứng 3D, nên lần đầu sẽ tải mô hình đo chiều sâu (~99 MB) từ GitHub.
`npm run render` dùng `--gl=angle` (GPU). Máy không có GPU: đổi thành `--gl=swangle`.

## Làm video của bạn
Mỗi video là một project có kịch bản, ảnh/clip và file xuất riêng. Làm nhiều tập thì đặt chung tiền tố, ví dụ `da-lat-ep01`, `da-lat-ep02`.

### 1. Tạo project
Bỏ ảnh và clip vào `assets/da-lat-ep01/`. Cảnh xếp theo thứ tự tên file, nên đặt tên như `01-duong-di.mp4`, `02-cho-dem.jpg`. Sau đó chạy:

```bash
npm run new -- da-lat-ep01      # tạo projects/da-lat-ep01/config.tsx, mỗi file một cảnh
```
Tên project chỉ gồm chữ không dấu, số và dấu gạch ngang.

### 2. Chỉnh trong studio, không cần biết code

```bash
npm run studio -- da-lat-ep01
```
Trình duyệt mở ra với bản xem trước ở giữa và bảng chỉnh bên phải, mục **Default Props**. Studio tự xử lý ảnh và clip; cảnh nào chưa xong sẽ hiện "Đang chờ media".

| Muốn | Làm trên bảng chỉnh |
|---|---|
| Đổi chữ | Gõ vào `title` và `subtitle` |
| Cảnh dài hơn hoặc ngắn hơn | Đổi `seconds` (1.6 và 3.2 khớp nhịp nhạc) |
| Lấy clip từ đoạn sau | Đổi `startAt` |
| Sáng hơn, ấm hơn, rực hơn | Đổi `brightness`, `warmth`, `saturation` trong `look` |
| Thêm hiệu ứng 3D cho ảnh | Bật `depth`. Lần đầu sẽ tải mô hình ~99 MB từ GitHub; nếu không bật, ảnh chỉ lia và phóng phẳng |
| Đổi chuyển động máy quay của ảnh | Đổi `cameraFrom` và `cameraTo` |
| Chuyển cảnh mờ chồng chậm rãi | Đổi `transition` thành `soft` |
| Thêm hoặc bớt cảnh | Bấm **+** cuối danh sách cảnh, hoặc **×** cạnh một cảnh |
| Dùng nhạc riêng | Bỏ file vào `assets/da-lat-ep01/` rồi gõ tên file vào `music` |

Kéo con số màu xanh, hoặc bấm vào rồi gõ. Dấu ⓘ cạnh mỗi mục giải thích công dụng. Mọi thay đổi được lưu ngay vào file của project, Cmd+Z (Ctrl+Z) để hoàn tác. Muốn đổi thứ tự cảnh thì di chuyển các khối cảnh trong `projects/da-lat-ep01/config.tsx`.

`npm run studio` không kèm tên sẽ hiện tất cả project. Khi đó, bạn tự chạy `npm run assets -- <tên>` sau khi đổi `file`, `startAt`, `cropX`, `sharpen`, `zoom` của ảnh, `depth`, `denoise`, `foliage`, `depthSmoothing`, `waterline` hoặc `music`.

### 3. Xuất video

```bash
npm run render -- da-lat-ep01   # xuất out/da-lat-ep01.mp4
```

### Chia sẻ project
Git bỏ qua `assets/` và mọi project trừ phim mẫu, nên video cá nhân chỉ nằm trên máy bạn. Muốn đưa kịch bản lên git thì thêm dòng `!/projects/<tên>/` vào `.gitignore`. Ảnh và clip không bao giờ được đưa lên.

### Ghi chú về config
- `file` có thể là một phần tên file gốc, ví dụ mã Unsplash hoặc Pexels. Clip Pexels đôi khi tải về với mã khác mã trên trang web; hãy dùng mã trong tên file.
- Trong `cameraFrom`/`cameraTo`, giữ `forward` ≤ 0,3 để viền vật thể không méo.
- `foliage` chỉ hợp với tán lá tối trên nền trời xanh.
- File chỉ chứa giá trị thuần. Nếu thêm biến hoặc gọi hàm, studio sẽ không lưu được nữa.
- Nhạc cố định 41,6 giây, 75 BPM (mỗi ô nhịp 3,2 giây). Đổi độ dài phim thì sửa `scripts/music.ts` hoặc thay `public/music.wav`. Muốn dùng nhạc riêng thì bỏ file vào `assets/<tên>/` và gõ tên file vào `music`.

## Cấu trúc
| File | Việc |
|---|---|
| `projects/<tên>/config.tsx` | Kịch bản phim |
| `src/schema.ts` | Các mục trên bảng chỉnh của studio |
| `src/config.ts` | Khổ video và kiểu dữ liệu của engine |
| `src/projects.ts` | Tìm các project |
| `src/engine.ts` | Shader WebGL: máy quay 3D, trường ảnh, quầng sáng, màu |
| `src/Film.tsx` | Ghép cảnh, tiêu đề, chuyển cảnh |
| `scripts/new.ts` | Tạo project từ thư mục ảnh/clip |
| `scripts/studio.ts` | Mở studio và xử lý ảnh/clip khi bạn chỉnh |
| `scripts/prepare.ts` | Đo chiều sâu, tách lớp lá, cắt clip |
| `scripts/music.ts` | Tổng hợp nhạc nền |

## Giấy phép cần lưu ý
- Ảnh/clip gốc không kèm trong mã nguồn. Xem điều khoản của Unsplash và Pexels trước khi chia sẻ lại file gốc.
- Remotion có giấy phép riêng; công ty nên kiểm tra tại remotion.dev/license.
- Phông Lora và Montserrat: SIL Open Font License.

## Giấy phép mã nguồn

Mã nguồn theo [giấy phép MIT](LICENSE). Các thành phần bên thứ ba ở trên giữ giấy phép riêng.
