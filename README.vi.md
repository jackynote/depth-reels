# depth-reels

[English](README.md)

Biến ảnh và cảnh quay thực tế thành video dọc 9:16 phong cách điện ảnh, bằng TypeScript + Remotion + WebGL2. Bạn đưa tư liệu (du lịch, ẩm thực, bất động sản, sản phẩm, sự kiện), còn chuyển động máy, màu, tiêu đề và cắt cảnh do mã nguồn lo. Ảnh tĩnh có chuyển động máy quay 3D theo chiều sâu.

> **Chưa có cảnh quay, chỉ có ý tưởng hoặc kịch bản?** Hãy dùng dự án anh em [script-reels](https://github.com/jackynote/script-reels), dựng video có lời dẫn hoàn toàn bằng code.

<p align="center"><a href="docs/demo.mp4?raw=true"><img src="docs/preview.webp" width="300" alt="Xem trước phim mẫu"></a></p>

[Tải phim mẫu đầy đủ có tiếng (MP4, 42 giây, 9 MB)](docs/demo.mp4?raw=true), render bằng mã nguồn này và nén còn 720p.

Phim mẫu đi kèm giới thiệu Đà Nẵng – Hội An, dài 41,6 giây.

## Cần có
Node 20 trở lên, FFmpeg (`brew install ffmpeg`).

## Chạy
Tải các ảnh và clip trong bảng [Sample media](README.md#sample-media) về một thư mục trước, rồi chạy:

```bash
npm install
npm run assets -- ~/Downloads   # tìm ảnh/clip gốc theo mã, đo chiều sâu, tách lớp, cắt clip
npm run music                   # tạo public/music.wav
npm run studio                  # xem trước và chỉnh trực tiếp
time npm run render             # xuất out/film.mp4
```
Lần đầu `assets` tải mô hình đo chiều sâu (~99 MB) từ GitHub.
`npm run render` dùng `--gl=angle` (GPU). Máy không có GPU: đổi thành `--gl=swangle`.

## Đổi nội dung
Toàn bộ kịch bản nằm trong `src/config.ts`: thứ tự cảnh, thời lượng, chữ, chuyển động máy, màu.
- `src` là mã của ảnh Unsplash hoặc clip Pexels, khớp với một phần tên file gốc. Clip Pexels đôi khi tải về với mã khác mã trên trang web; hãy dùng mã trong tên file.
- `from`/`to` là vị trí máy quay `[ngang, dọc, tiến]`. Giữ `tiến` ≤ 0,3 để viền vật thể không méo.
- `foliageLayer` chỉ hợp với tán lá tối trên nền trời xanh.
- Nhạc cố định 41,6 giây, 75 BPM (mỗi ô nhịp 3,2 giây). Đổi độ dài phim thì sửa `scripts/music.ts` hoặc thay `public/music.wav`.

## Cấu trúc
| File | Việc |
|---|---|
| `src/config.ts` | Kịch bản phim |
| `src/engine.ts` | Shader WebGL: máy quay 3D, trường ảnh, quầng sáng, màu |
| `src/Film.tsx` | Ghép cảnh, tiêu đề, chuyển cảnh |
| `scripts/prepare.ts` | Đo chiều sâu, tách lớp lá, cắt clip |
| `scripts/music.ts` | Tổng hợp nhạc nền |

## Giấy phép cần lưu ý
- Ảnh/clip gốc không kèm trong mã nguồn. Xem điều khoản của Unsplash và Pexels trước khi chia sẻ lại file gốc.
- Remotion có giấy phép riêng; công ty nên kiểm tra tại remotion.dev/license.
- Phông Lora và Montserrat: SIL Open Font License.

## Giấy phép mã nguồn

Mã nguồn theo [giấy phép MIT](LICENSE). Các thành phần bên thứ ba ở trên giữ giấy phép riêng.
