# Wordwall — Product & UI/UX Design Specification (`design.md`)

> **Nguồn tham chiếu:** Khảo sát trực tiếp từ website [`https://www.wordwall.net/`](https://www.wordwall.net/) trên cả giao diện Desktop (`1440×900`) và Mobile (`390×844`).
> **Mục tiêu tài liệu:** Đặc tả toàn diện hệ thống thiết kế giao diện (UI/UX, Design Tokens, Layout, Responsive, Component Library) và kiến trúc chức năng (Templates, Interactive Player, Switching Engine, Printables, Assignments, Community, Pricing & Permissions) để làm bản thiết kế gốc cho việc xây dựng sản phẩm tương tự.
> **Quy ước đánh dấu:**
> - Các phần phân tích trang công khai (`/`, `/features`, `/community`, `/resource/:id/:slug`, `/about/template/:slug`, `/price-plans`, `/price-plans/school`, `/account/login`, `/account/basicsignup`, `/about`) được **quan sát trực tiếp** trên trang sống.
> - Các màn hình sau đăng nhập (`Activity Editor`, `My Activities`, `My Results`, `AI Generator`) được **đặc tả dựa trên mô tả chính thức** tại `/features`, `/about/template/quiz` và chuẩn kiến trúc hệ thống (có ghi chú rõ `[Post-Login Spec]`).

---

## 1. Tổng quan sản phẩm (Product Overview)

### 1.1. Định vị & Giá trị cốt lõi
**Wordwall** là nền tảng tạo học liệu tương tác và phiếu bài tập in ấn dành cho giáo viên với khẩu hiệu **"Create better lessons quicker"** (*"More teaching, less prep."*).

Nguyên lý kiến trúc đặc trưng nhất của Wordwall là **Tách biệt Nội dung và Khuôn mẫu (Content–Template Separation)**:
1. Giáo viên chỉ cần nhập bộ nội dung một lần (từ khóa – định nghĩa, câu hỏi – đáp án, danh sách từ, nhóm phân loại, hoặc sinh bằng AI).
2. Hệ thống tự động biên dịch cùng một bộ dữ liệu đó sang:
   - **Nhiều trò chơi tương tác (Interactives)** khác nhau chỉ bằng 1 cú nhấp (*Switch template*).
   - **Nhiều phong cách đồ họa (Visual styles / Themes)** thay đổi toàn bộ hình ảnh, font chữ, hiệu ứng âm thanh.
   - **Phiếu bài tập in / PDF (Printables)** sẵn sàng cho lớp học hoặc bài tập về nhà.
   - **Bài giao học sinh (Student Assignments)** có chấm điểm tự động và bảng thống kê kết quả.

### 1.2. Quy mô nền tảng tham chiếu (Quan sát tại `/about` & `/price-plans`)
| Chỉ số | Giá trị quan sát |
| :--- | :--- |
| Tài nguyên đã được tạo | `125,578,394+` |
| Thư viện cộng đồng | `30,000,000+` hoạt động sẵn dùng |
| Số lượng khuôn mẫu | `34` Interactive templates & `20` Printable formats |
| Ngôn ngữ hỗ trợ | `45` ngôn ngữ (bao gồm Tiếng Việt, đa hệ chữ Latin/CJK/Cyrillic...) |
| Giáo viên trả phí / Trường học | `600,000+` giáo viên đăng ký; `9,000+` trường học |
| Chứng nhận tuân thủ giáo dục | **iKeepSafe COPPA** & **FERPA** |

### 1.3. Nhóm người dùng (User Personas)
1. **Guest (Khách vãng lai):** Xem landing page, tìm hiểu tính năng/template, chơi thử trực tiếp một số hoạt động công khai được gắn link/nhúng, xem danh sách Community mẫu (bị giới hạn tìm kiếm, in ấn, tùy chỉnh cài đặt và đổi theme).
2. **Teacher — Basic (Free):** Tạo tối đa 3 hoạt động, sử dụng 12 template chuẩn, đổi template/visual style, chia sẻ cơ bản, giao bài tập và nhúng website.
3. **Teacher — Standard:** Tạo/chỉnh sửa không giới hạn, tìm kiếm thư viện 30M+ tài nguyên, **Generate With AI**, tùy chỉnh đầy đủ Activity Settings (timer, lives, shuffle, anti-cheat), in & tải PDF worksheet.
4. **Teacher — Pro:** Toàn bộ tính năng Standard + mở khóa thêm **22 Pro templates** (đủ 34 interactives) + quyền truy cập sớm template mới.
5. **School Plan (Multi-user Admin & Teachers):** Gói tổ chức theo bậc số lượng giáo viên (`1`, `2`, `3`, `≤5`, `≤10`, `≤20`, `≤50`, `More`), kích hoạt qua licence key hoặc mã mời (`invite code`).
6. **Student (Học sinh):** Không bắt buộc tạo tài khoản; truy cập trực tiếp qua link Assignment, QR code, Google Classroom hoặc IFrame nhúng để làm bài trên mọi thiết bị (điện thoại, tablet, laptop, bảng tương tác).

---

## 2. Hệ thống thiết kế giao diện (UI Design System)

### 2.1. Phong cách thẩm mỹ (Visual Direction)
Wordwall sử dụng phong cách **Clean EdTech Utility + Playful Classroom Canvas**:
- **Shell (Khung ứng dụng):** Cực kỳ sáng, gọn, trực quan, ít nhiễu; dùng nền xanh da trời nhạt (`sky-tint`) ôm các khối card trắng viền mảnh (`1px`), gần như phẳng (không dùng drop-shadow nặng hay gradient rườm rà), giúp người dùng giáo viên ở mọi độ tuổi thao tác nhanh.
- **Game Stage (Sân khấu trò chơi):** Đối lập có chủ đích với shell — giàu màu sắc, có chủ đề minh họa sống động (Underwater, Classroom, Clouds, Primary...), âm thanh phản hồi tức thời, nút lớn dễ chạm trên bảng tương tác (interactive whiteboard) và màn hình di động.
- **Minh họa (Illustrations):** Tranh minh họa phẳng/nét tay thân thiện học đường (màu xanh dương chủ đạo kết hợp điểm nhấn hồng san hô, vàng cam, xanh lá).

### 2.2. Bảng màu (Color Tokens)
> *Lưu ý đo đạc:* Giá trị `#03ABF2` được trích xuất trực tiếp từ `<meta name="theme-color">`. Các mã màu bề mặt khác được đối chiếu trực quan từ render sống của `wordwall.net` ở `1440×900` và `390×844` (trình duyệt sandbox không hỗ trợ `getComputedStyle`).

```css
:root {
  /* Brand & Primary Actions */
  --color-brand-primary: #03ABF2;        /* Verified from <meta name="theme-color"> */
  --color-brand-primary-hover: #0295D4;  /* Solid CTA hover */
  --color-brand-link: #039BE5;           /* Inline links, activity card titles */

  /* Surfaces & Canvas */
  --color-bg-canvas: #DDF2FC;            /* Soft pale sky-blue outer page background */
  --color-surface-card: #FFFFFF;         /* Main content containers & activity cards */
  --color-surface-muted: #F2F4F7;        /* Accordion bars, secondary control backgrounds */
  --color-surface-footer: #EDF2F7;       /* Footer band */

  /* Borders & Dividers */
  --color-border-subtle: #D8E2E8;        /* Card hairline borders */
  --color-border-control: #C8D1D9;       /* Outlined buttons (Log In / Sign Up) & inputs */
  --color-divider: #E5E7EB;              /* Section horizontal rules */

  /* Typography */
  --color-text-primary: #1F2937;         /* Headings, bold labels, main copy */
  --color-text-secondary: #5A6577;       /* Subtitles, author attribution, muted tagline */
  --color-text-inverse: #FFFFFF;         /* Text on primary blue buttons & mobile blue header */

  /* Promotional & Plan Accents */
  --color-promo-bg: #F5ECFF;             /* Dismissible 10% discount sub-banner */
  --color-promo-text: #7C3AED;           /* Promo headline & outlined CTA text/border */
  --color-plan-standard-bg: #EFF8FF;     /* Standard plan card tint */
  --color-plan-standard-cta: #0284C7;    /* Standard plan CTA */
  --color-plan-pro-bg: #F0FDF4;          /* Pro (Recommended) card tint */
  --color-plan-pro-accent: #16A34A;      /* Pro badge & CTA green */

  /* Semantic & Game Feedback */
  --color-feedback-correct: #22C55E;     /* Checkmark / correct answer feedback */
  --color-feedback-wrong: #EF4444;       /* Cross / incorrect answer feedback */
  --color-badge-gold: #F59E0B;           /* Creator gold badge icon */
  --color-social-facebook: #1877F2;      /* Floating/inline share dock */
  --color-social-pinterest: #E60023;     /* Floating/inline share dock */
}
```

### 2.3. Hệ thống chữ (Typography)
Wordwall sử dụng font **geometric rounded sans-serif** cho nhận diện thương hiệu, tiêu đề và nút bấm (tạo cảm giác thân thiện lớp học), kết hợp sans-serif sạch, độ mở ký tự lớn cho văn bản dài và hỗ trợ đa bảng chữ cái (45 ngôn ngữ). Riêng trong game engine cho phép đổi font (vd: `Default`, `Primary` thiết kế chữ tròn đơn nét cho trẻ mầm non/tiểu học).

| Role | Size (Desktop) | Size (Mobile) | Weight | Line Height | Ứng dụng |
| :--- | :---: | :---: | :---: | :---: | :--- |
| **Hero H1** | `40px–44px` | `28px–32px` | `700` | `1.15` | `"More teaching, less prep."` |
| **Page / Section H2** | `26px–32px` | `22px–24px` | `700` | `1.25` | `"Easy as 1-2-3"`, `"Visual styles and options"` |
| **Card / Block H3** | `18px–20px` | `16px–18px` | `700` | `1.3` | Tên template, tiêu đề hoạt động (`IN, ON, UNDER`) |
| **Body Regular** | `15px–16px` | `14px–15px` | `400` | `1.55` | Mô tả tính năng, nội dung FAQ, hướng dẫn chơi |
| **Meta / Label** | `12px–14px` | `12px–13px` | `500–600` | `1.4` | `by Author`, loại template, số lượt thích, tag chips |
| **CTA Button** | `14px–18px` | `14px–16px` | `600–700` | `1.2` | Header CTA (`14px`), Hero Primary CTA (`16–18px`) |

### 2.4. Hệ thống khoảng cách, Bo góc & Kích thước chuẩn (Spacing & Metrics)
- **Thang khoảng cách:** Bội số `4px / 8px` (`4`, `8`, `12`, `16`, `24`, `32`, `48px`).
- **Bo góc (Border Radius):**
  - Input & Outlined Header Button: `4px`
  - Primary CTA & Feature Cards: `6px–8px`
  - Tag chips & Badges: `4px` hoặc `9999px` (pill cho badge `Recommended`, `New`)
  - Game answer tiles: Phụ thuộc Visual Style (`4px` ở Classic, bo mềm ở Clouds/Underwater).
- **Kích thước đo thực tế trên DOM (`1440×900`):**
  - Sticky Top Navbar: cao `52px` (Desktop) / `53px` (Mobile)
  - Nav `Log In` button: `~70×32px` | Nav `Sign Up For Free` button: `~137×32px`
  - Hero Primary CTA (`Sign Up To Start Creating`): `~251×56px` (Desktop), `~223×49px` (Mobile)
  - Marketing / Features Centered Card: rộng `706px`–`1000px` căn giữa trên nền xanh nhạt
  - Community Main Container: rộng `1072px` (4 cột card, mỗi card `~222×197px`) + Promo Sidebar bên phải
  - Activity Player `<canvas>` Stage: `~958×556px` (tỷ lệ khung hình `~16:9` / `1.72:1`) trên Desktop; full-bleed `390×253.5px` trên Mobile.

### 2.5. Quy tắc Responsive (Desktop vs Mobile)
| Thành phần | Desktop (`>= 1024px`) | Mobile (`< 768px`, đo tại `390×844`) |
| :--- | :--- | :--- |
| **Header Bar** | Nền trắng `#FFFFFF`, cao `52px`, sticky top, hiển thị Logo + Tagline + Nav Links + Auth Buttons + Language Dropdown | Chuyển sang nền xanh thương hiệu `#03ABF2`, cao `53px`, Logo trắng bên trái + nút Hamburger 3 gạch trắng bên phải |
| **Navigation Menu** | Ngang trực tiếp trên Header | Slide-over Drawer từ cạnh phải (icon + label: Home, Features, Community, Contact, Price Plans, Log In, Sign Up For Free, Language; đáy drawer có Terms/Privacy) |
| **Promo Banner** | 1 dòng ngang (text + nút `Claim my discount` + `×`) | Xếp chồng dọc, nút `Claim my discount` rộng toàn khối |
| **Homepage Sections** | Hero 2 cột; 1-2-3 dạng 3 cột; Benefits 3×2; Templates 2 cột | Xếp chồng 1 cột toàn bộ (Hero text trên demo; card rộng `~330px`) |
| **Activity Player Stage** | Card căn giữa có Sidebar phải (Switch template + Visual style) và Floating Share Dock bám lề trái | Canvas **full-bleed** `100%` chiều rộng; bỏ Floating Share Dock (chuyển Facebook/Pinterest xuống dòng tác giả) |
| **Activity Actions** | Hiển thị đủ inline: `Edit Content`, `Save`, `Like`, `Print worksheet`, `Embed` | Rút gọn còn `Edit Content | More ^` (nhấn `More` mở dropdown kèm backdrop) |
| **Settings / Leaderboard / Switch** | 3-Tab Panel (`Activity settings`, `Leaderboard`, `Assignments`) + Sidebar phải | Bỏ thanh 3 tabs; hiển thị mở trực tiếp **Leaderboard**; **Switch template** xếp dưới dạng grid 2 cột; **Visual style & Fonts bị ẩn hoàn toàn** (`.hide-on-mobile`) |
| **Footer** | 2 cột rộng (Site map + COPPA/FERPA | 45 ngôn ngữ inline) | Xếp dọc: Logo giữa → lưới link 2 cột (ẩn danh sách 45 ngôn ngữ) → 2 huy hiệu COPPA/FERPA nằm ngang đáy |

### 2.6. Thư viện Component cốt lõi (Core UI Components)
1. **Top Navigation Bar:** Sticky top, logo grid-tile 3×3 + wordmark, tagline ẩn dần ở màn nhỏ, nút `Community` có icon kính lúp, nút Auth dạng outlined nhẹ, bộ chọn ngôn ngữ 3 cột (45 ngôn ngữ).
2. **Dismissible Promo Banner:** Nền tím pastel, thông điệp ưu đãi, nút CTA viền tím, nút đóng `×` (lưu trạng thái đóng trong session/cookie).
3. **Template Showcase Card:** Khung viền mảnh chia 2 phần — bên trái (~33%) nền xanh nhạt chứa icon/minh họa template, bên phải (~67%) nền trắng gồm tiêu đề đậm + mô tả 1–2 dòng.
4. **Community Activity Card (`~222×197px`):**
   - Ảnh thumbnail tỷ lệ `4:3` mô phỏng trực tiếp màn hình game.
   - Tiêu đề màu xanh link (cắt gọn tối đa 1–2 dòng).
   - Dòng tác giả `by <username>` + huy hiệu vàng (creator badge).
   - Nhãn loại template (`Quiz`, `Match up`, `Unjumble`...) + biểu tượng tim và bộ đếm Like (`♡ 310`).
5. **FAQ Accordion Item:** Thanh nền xám nhạt (`#F2F4F7`), icon chevron xanh `#03ABF2` xoay khi mở, nội dung trả lời dạng text + link chéo.
6. **Gated Overlay & Upsell Modals:**
   - **Proactive Sign-Up Modal:** Mở nhẹ khi khách truy cập Activity Player (cho phép đóng để chơi thử).
   - **Login-Required Overlay:** Phủ mờ lên Visual Style panel hoặc khi bấm `Edit Content` / `Save` / `Like` / `Embed`.
   - **Subscription-Required Modal:** Mở khi bấm `Print worksheet`, `Activity settings`, hoặc tìm kiếm Community khi chưa đăng ký gói (liệt kê lợi ích gói + CTA `Subscribe to Wordwall` + `Already have an account? Log in`).
7. **Loading & Empty States:**
   - Game Stage Loading: Vòng tròn chấm xanh `#03ABF2` xoay đều chính giữa khung trắng.
   - Empty State (vd: tab `Assignments`): Tranh minh họa tối giản + dòng giải thích (`"You haven't set any assignments yet."`) + nút CTA hành động ngay (`Set Assignment`).

---

## 3. Kiến trúc thông tin & Sơ đồ trang (Information Architecture)

### 3.1. Sơ đồ điều hướng tổng thể (Sitemap)

```mermaid
flowchart TD
    Root["Wordwall App"] --> Public["Public Marketing & Discovery"]
    Root --> Player["Interactive Player & Delivery"]
    Root --> Auth["Authentication"]
    Root --> Workspace["Teacher Workspace (Post-Login)"]

    Public --> Home["/ (Homepage)"]
    Public --> Features["/features (Features & FAQs)"]
    Public --> Templates["/about/template/:slug (Template Detail)"]
    Public --> Community["/community (Public Library)"]
    Public --> Pricing["/price-plans (Individual Plans)"]
    Public --> SchoolPricing["/price-plans/school (School Plans)"]
    Public --> About["/about (Metrics & Company)"]

    Player --> Resource["/resource/:id/:slug (Activity Player)"]
    Player --> StudentPlay["/play/:assignmentCode (Student Assignment)"]
    Player --> EmbedView["/embed/:id (IFrame Embed)"]
    Player --> TeacherProfile["/teacher/:id (Public Author Profile)"]

    Auth --> Login["/account/login"]
    Auth --> SignUp["/account/basicsignup"]
    Auth --> LicenseSignUp["/account/signup (Paid / License Key)"]

    Workspace --> Create["/create (Template Picker + Editor + AI)"]
    Workspace --> MyActivities["/myactivities (Folders & Resources)"]
    Workspace --> MyResults["/myresults (Assignment Analytics)"]
    Workspace --> AccountSettings["/account/settings (Billing & Profile)"]
```

### 3.2. Danh sách Route & Trạng thái truy cập
| Route | Trạng thái | Mục đích chính | Quyền truy cập |
| :--- | :--- | :--- | :--- |
| `/` | Đã quan sát | Landing page chuyển đổi đăng ký & giới thiệu template | Public |
| `/features` | Đã quan sát | Giới thiệu 8 nhóm tính năng chính + FAQ chi tiết | Public |
| `/about/template/:slug` | Đã quan sát | Trang SEO/giới thiệu từng template (`quiz`, `match`...) kèm ví dụ cộng đồng | Public |
| `/community` | Đã quan sát | Khám phá tài nguyên giáo viên theo từ khóa, độ tuổi, môn học | Public (xem mẫu) / Standard+ (tìm kiếm không giới hạn) |
| `/resource/:id/:slug` | Đã quan sát | Chơi game tương tác, đổi template/theme, chỉnh cài đặt, in, chia sẻ, giao bài | Public (chơi) / Auth & Paid (tùy chỉnh sâu) |
| `/price-plans` | Đã quan sát | Bảng giá cá nhân (Basic / Standard / Pro) theo tháng/năm | Public |
| `/price-plans/school` | Đã quan sát | Bảng giá trường học theo slider số lượng giáo viên | Public |
| `/account/login` | Đã quan sát | Đăng nhập bằng Google OAuth hoặc Email/Username + Password | Public |
| `/account/basicsignup` | Đã quan sát | Đăng ký tài khoản Basic miễn phí / Licence key | Public |
| `/about` | Đã quan sát | Số liệu nền tảng và giới thiệu sản phẩm | Public |
| `/teacher/:id` | Quan sát link | Hồ sơ tác giả và danh sách hoạt động công khai của giáo viên | Public |
| `/create` | `[Post-Login Spec]` | Chọn template, nhập nội dung thủ công hoặc Generate With AI | Authenticated |
| `/myactivities` | `[Post-Login Spec]` | Quản lý tài nguyên cá nhân, thư mục, trạng thái Public/Private | Authenticated |
| `/myresults` | `[Post-Login Spec]` | Theo dõi điểm, thời gian, chi tiết từng câu của học sinh theo Assignment | Authenticated |
| `/play/:assignmentCode` | `[Post-Login Spec]` | Màn hình làm bài tập không xao nhãng dành riêng cho học sinh | Public via Link/Code |
| `/embed/:id` | `[Post-Login Spec]` | Phiên bản nhúng IFrame cho LMS/Website ngoài | Public via Embed |

---

## 4. Đặc tả giao diện từng màn hình (Screen-by-Screen UI Breakdown)

### 4.1. Homepage (`/`)
Bố cục gồm các khối card trắng xếp dọc trên nền xanh nhạt, tối ưu cho phễu chuyển đổi nhanh:
1. **Top Navbar + Promo Banner + Cookie Consent** (lần đầu vào trang: Reject / Accept / Preferences).
2. **Hero Card (2 cột):**
   - *Trái:* H1 `"More teaching, less prep."`, 3 gạch đầu dòng kèm icon dấu tích xanh (tạo trong 1 phút, thư viện 30M hoạt động, 30+ loại hoạt động/AI/in ấn), CTA chính xanh dương `"Sign Up To Start Creating"`.
   - *Phải:* Minh họa khung tablet tương tác `"Create activities like these"` hiển thị mẫu trò chơi *Quiz* chủ đề *Clouds* (`"Hace sol"` + ảnh bầu trời + 4 nút đám mây đáp án).
3. **"Easy as 1-2-3" Card:** 3 bước ngang có số thứ tự lớn và tranh minh họa quy trình:
   - `1. Pick a template.`
   - `2. Enter your content.` (minh họa bảng nhập cặp từ + nút `Done`)
   - `3. Play your activity on any device, or print it.` (minh họa worksheet + laptop + tablet)
4. **"Built to save you time" Card:** Lưới `3×2` gồm 6 lợi ích cốt lõi (*Create in 1 minute + AI*, *30+ activity types*, *Ready-to-use activities*, *Print any activity*, *Teach your way*, *Customize as you like*) kèm 2 nút CTA song song: `"Sign Up To Start Creating"` (Primary) + `"Explore Plans"` (Outlined).
5. **"Find out about our templates" Card:** Lưới 2 cột gồm **12 Standard Templates** (nhấp vào từng card đi tới `/about/template/:slug`), chốt cuối bằng CTA `"Sign Up To Start Creating"`.
6. **Footer:** Site map 2 cột nhỏ + Legal links (`Cookie Policy`, `Privacy Policy`, `Terms Of Use`) + 2 huy hiệu **iKeepSafe COPPA / FERPA** + danh sách **45 ngôn ngữ** dạng liên kết inline ngăn bằng dấu `|` (bên phải).

### 4.2. Features Page (`/features`)
- **Anchor Sub-navigation:** 8 liên kết nhảy nhanh trên đầu card trắng.
- **8 Section xen kẽ (Alternating 2-column layout):** Trái văn bản + FAQ accordion, phải tranh minh họa (và đảo chiều giữa các mục), ngăn cách bằng đường kẻ mảnh ngang:
  1. *Interactives and printables*
  2. *Create using templates*
  3. *Switching template*
  4. *Edit any activity*
  5. *Visual styles and options*
  6. *Student assignments*
  7. *Sharing with teachers*
  8. *Embedding on a website*

### 4.3. Template Detail Pages (`/about/template/:slug`)
Quan sát tồn tại 2 biến thể bố cục:
- **Biến thể đầy đủ (như `/about/template/quiz` — chuẩn mới nên dùng cho toàn bộ template):**
  1. Hero giới thiệu template (icon + mô tả chuyển đổi nhanh + CTA `Create a <Template>`).
  2. *"Examples from other teachers"*: Lưới 4 cột × 12 thẻ hoạt động cộng đồng + nút `Show all examples`.
  3. *"How it works"*: 5 bước từ chọn template → nhập tay/Generate With AI → xem trước & đổi định dạng → chia sẻ (Link, QR, Google Classroom, Embed, Print) → giao Assignment.
  4. *"When should teachers use this?"*: 5 thẻ kịch bản sử dụng sư phạm.
  5. *"Benefits table"*: Bảng so sánh 3 cột (`Feature | Wordwall | Generic alternative`) với 9 tiêu chí + CTA.
  6. *"Frequently asked questions"*: 10 mục FAQ có thể mở/đóng.
  7. *"Related templates"*: Liên kết chéo sang các template liên quan.
- **Biến thể rút gọn (như `/about/template/match`):** Giới thiệu 3 đoạn + CTA → lưới ví dụ cộng đồng 4 cột → danh sách cross-link 11 template khác.

### 4.4. Community Page (`/community`)
- **Bố cục 2 cột trên Desktop:**
  - *Cột chính (`~1072px`):*
    - Thanh tiêu đề H1 `"Community"` + thanh tìm kiếm `"Search for public activities..."` kèm nút kính lúp xanh (hiển thị trạng thái bị khóa `Subscription required` với tài khoản chưa trả phí).
    - Khối **"Browse by tag"** (có nút `Show all`): Tự động bản địa hóa theo vùng địa lý — ví dụ tại Việt Nam hiển thị nhóm **Độ tuổi/Cấp học** (`Mầm Non`, `Nhà Trẻ`, `Mẫu Giáo`, `Tiểu Học`, `Lớp 1`–`Lớp 8`, `Trung Học Cơ Sở`...) và **Môn học** (`Âm Nhạc`, `Công Nghệ`, `Đạo Đức`, `Địa Lý`, `English (ESL)`, `GDCD`, `GDTC`...).
    - **Activity Grid:** Lưới 4 cột hiển thị 30 thẻ hoạt động phổ biến/mẫu.
  - *Cột phụ (Right Promo Sidebar):* Thẻ khuyến khích đăng ký gói (*"Access over 30 million teacher-made resources when you subscribe."*, minh họa, CTA `Subscribe to Wordwall` + link `Sign up`).

### 4.5. Interactive Activity Player (`/resource/:id/:slug`) — Màn hình trung tâm
Đây là màn hình phức tạp và quan trọng nhất của toàn bộ hệ thống:

```
+-----+---------------------------------------------+----------------------+
| FB  |                                             | Switch template      |
| Pin |          INTERACTIVE GAME CANVAS            |  [x] Quiz            |
| </> |             (958 x 556, ~16:9)              |  [ ] Gameshow quiz   |
|     |   Start: [Preview] [Play] | Sound | Full    |  [ ] Open the box    |
|     |   Live:  Timer | Score | Pause | <1/6>      |  [ ] Spin the wheel  |
|     |                                             |  [ ] Anagram         |
|     |                                             |  [Show all (7)]      |
|     |                                             +----------------------+
|     |                                             | Visual style         |
|     |                                             |  [Underwater] [Class]|
|     |                                             |  [Classic] [Show all]|
|     |                                             | Fonts: [Default  v]  |
+-----+---------------------------------------------+----------------------+
      | IN, ON, UNDER                         [Set Assignment] [Share]     |
      | by Embassycr [badge]   [L3] [ESL]                                  |
      | Edit Content | Save | Like | Print worksheet | Embed               |
      +--------------------------------------------------------------------+
      | [Activity settings]  [Leaderboard]  [Assignments]                  |
      |  Timer | Pace | Mastery | Anti-cheating | Layout | Lives slider    |
      +--------------------------------------------------------------------+
```

- **Trạng thái Game Stage (`<canvas>`):**
  1. *Loading:* Spinner chấm tròn xanh `#03ABF2`.
  2. *Start Screen:* Hiển thị tên template, tên hoạt động, 2 nút trung tâm (`Preview` xem nhanh & `Play` bắt đầu), mô tả luật chơi ngắn, góc dưới phải có nút **Mute/Audio** và **Fullscreen**.
  3. *Active Gameplay HUD:*
     - Góc trên trái: Đồng hồ đếm giờ (`0:12`).
     - Góc trên phải: Điểm số (`✓ 0`).
     - Vùng trung tâm: Hình nền động theo Visual Style (vd: `Underwater` có san hô/bong bóng), câu hỏi + ảnh minh họa, các ô đáp án lớn có phản hồi `✓`/`✕` và âm thanh ngay lập tức.
     - Góc dưới trái: Nút **Pause**.
     - Giữa dưới: Thanh điều hướng câu hỏi (`< 1 of 6 >`).
     - Góc dưới phải: **Audio toggle** & **Exit Fullscreen**.
  4. *End Screen:* Bảng tổng kết điểm/thời gian, nút `Show answers` (nếu bật), `Leaderboard` (nếu template tính điểm), `Start again`.
- **Action & Metadata Row:**
  - Tiêu đề hoạt động + 2 nút CTA chính: `Set Assignment` (giao bài học sinh) và `Share` (chia sẻ công khai/riêng tư).
  - Tác giả (`by Embassycr` + huy hiệu vàng dẫn tới `/teacher/:id`) + tag chips (`L3`, `ESL`).
  - Thanh tác vụ nhanh: `Edit Content` (fork bản sao chỉnh sửa), `Save` (lưu bookmark), `Like`, `Print worksheet`, `Embed`.
- **Bottom 3-Tab Panel (Desktop):**
  1. **Activity settings:** Chia nhóm rõ ràng (*Timer*, *Pace control*, *Mastery*, *Anti-cheating*, *Layout format*, *Activity mode*).
  2. **Leaderboard:** Bảng xếp hạng (`Rank`, `Name`, `Score`, `Time`) hoặc thông báo trạng thái cho template mở (vd: Quiz open-ended không tạo leaderboard mặc định trừ khi cấu hình/dùng template chấm điểm).
  3. **Assignments:** Danh sách bài đã giao từ hoạt động này hoặc empty state + nút `Set Assignment`.

### 4.6. Price Plans (`/price-plans` & `/price-plans/school`)
- **Điều khiển đầu trang:**
  - Tab chuyển đổi: `Individual plans` | `School plans`.
  - Banner khuyến mãi 10% (nếu có chiến dịch).
  - Công tắc chu kỳ thanh toán: `Pay Monthly` ↔ `Pay Annually` (nhãn giảm ~40% / *"almost 5 months free"*).
- **3 Cột gói cá nhân (giá bản địa hóa theo khu vực, ví dụ `VND` kèm ưu đãi 10% tại thời điểm khảo sát):**
  - **Basic (`₫0`):** Khung trung tính, giới hạn tạo 3 hoạt động, 12 standard templates.
  - **Standard (`₫99,000/tháng` hoặc `₫66,000/tháng` trả năm):** Nền xanh nhạt `#EFF8FF`, CTA `#0284C7`.
  - **Pro (`₫148,500/tháng` hoặc `₫99,000/tháng` trả năm):** Gắn nhãn `Recommended`, nền xanh lá nhạt `#F0FDF4`, CTA `#16A34A`, kèm danh sách đầy đủ 22 Pro templates.
- **Phần dưới:** Bảng so sánh tính năng chi tiết theo dòng + Social proof (`"Over 600,000 educators..."`) + 3 trích dẫn đánh giá giáo viên.
- **School Plans (`/price-plans/school`):** Thanh kéo tương tác chọn quy mô giáo viên (`1`, `2`, `3`, `up to 5`, `up to 10`, `up to 20`, `up to 50`, `More`) tự động cập nhật giá gói năm cho Standard và Pro (vd: mức `up to 5` giảm *"5 users for the price of 4"*), kèm mục School FAQs (báo giá/invoice, dùng thử, mời giáo viên vào gói trường).

### 4.7. Authentication (`/account/login` & `/account/basicsignup`)
- **Log In:** Card trắng căn giữa trên nền xanh nhạt; nút **Sign in with Google** đặt ưu tiên trên cùng → đường phân cách `OR` → `Email or username`, `Password`, checkbox `Remember me?`, nút `Log In`, liên kết phụ (`Forgot your password?`, `Sign up with licence key`, `Sign up for free basic account`).
- **Sign Up (Basic):** Nút **Sign in with Google** → `OR` → `Email address`, `Password` (có icon ẩn/hiện mật khẩu), `Confirm password` (có icon ẩn/hiện), dropdown `Location` (103 quốc gia có cờ, tự động nhận diện vùng như `Vietnam`), checkbox bắt buộc đồng ý Terms/Privacy/Cookie Policy, checkbox tùy chọn nhận email marketing, CTA `Sign up for free`, và đường dẫn `Sign up with a licence key or invite code`.

### 4.8. Authenticated Teacher Workspace `[Post-Login Spec]`
Dựa trên các chức năng được mô tả trong `/features` và `/about/template/quiz`, khu vực sau đăng nhập gồm 4 màn hình cốt lõi:
1. **Template Picker & Activity Editor (`/create`):**
   - *Bước 1 (Pick a template):* Lưới 34 templates phân nhóm rõ `Standard (12)` và `Pro (22)` (có biểu tượng khóa/nâng cấp cho gói chưa đủ), ô tìm kiếm nhanh template, tab chọn nhanh `Generate With AI`.
   - *Bước 2 (Edit content):* Thanh tiêu đề hoạt động + nút `Instruction` (tùy chọn); danh sách item động theo schema template (kéo thả đổi thứ tự, nhân bản, xóa, thêm item mới, nút đính kèm ảnh/âm thanh tích hợp tìm kiếm ảnh an toàn cho lớp học); nút `Done` biên dịch ngay sang Activity Player.
   - *AI Generator Modal/Panel:* Nhập prompt chủ đề + độ tuổi/ngôn ngữ HOẶC tải lên tài liệu (PDF/DOCX/TXT) → xem trước danh sách câu hỏi sinh ra → chỉnh sửa rồi lưu thành hoạt động.
2. **My Activities (`/myactivities`):**
   - Thanh công cụ: Nút `Create Activity`, `New Folder`, tìm kiếm tài nguyên cá nhân, lọc `All / Private / Public / Saved`.
   - Hiển thị dạng lưới thẻ (giống Community Card nhưng thêm menu `⋮`: *Edit content*, *Rename*, *Duplicate*, *Move to folder*, *Share / Make Public*, *Set Assignment*, *Embed*, *Delete*).
   - Thanh báo quota cho gói Basic (ví dụ `2 / 3 activities used` + nút Upgrade).
3. **My Results (`/myresults`):**
   - Danh sách các Assignment đã tạo (trạng thái Active / Closed, số học sinh đã nộp, hạn nộp).
   - Trang chi tiết 1 Assignment gồm 4 khu vực:
     - *Summary KPIs:* Số lượt nộp, Điểm trung bình, Điểm cao nhất, Thời gian nhanh nhất.
     - *Score Distribution Chart:* Biểu đồ phân bố điểm số.
     - *Results by Question:* Bảng tỷ lệ trả lời đúng/sai từng câu hỏi giúp giáo viên phát hiện lỗ hổng kiến thức.
     - *Results by Student:* Bảng chi tiết từng học sinh (tên, thời điểm nộp, điểm, thời gian, drill-down xem đáp án cụ thể từng câu) + nút xuất CSV/Excel.
4. **Student Assignment Player (`/play/:assignmentCode`):**
   - Giao diện tối giản tuyệt đối (ẩn thanh điều hướng Wordwall, ẩn Community, ẩn Switch template/Edit để tránh xao nhãng).
   - Màn hình vào bài: Yêu cầu nhập tên học sinh (nếu giáo viên bật `Enter name`) hoặc chơi ẩn danh → tải thẳng `<canvas>` game theo đúng Visual Style & Activity Settings giáo viên đã khóa → tự động gửi kết quả về `My Results` khi hoàn thành.

---

## 5. Đặc tả hệ thống chức năng chi tiết (Functional Specification)

### 5.1. Danh mục đầy đủ 34 Interactive Templates & 20 Printables

#### A. 12 Standard Templates (Có mặt từ gói Basic trở lên)
| # | Tên Template | Cơ chế tương tác | Schema nội dung đầu vào | Hỗ trợ Printable |
| :-: | :--- | :--- | :--- | :---: |
| 1 | **Match up** | Kéo thả từng từ khóa vào đúng định nghĩa/hình ảnh | `PairSet` (keyword ↔ definition/image) | Có |
| 2 | **Quiz** | Chuỗi câu hỏi trắc nghiệm nhiều lựa chọn | `QuestionSet` (question + 2–6 options + correct flag) | Có |
| 3 | **Flash cards** | Thẻ lật 2 mặt (mặt trước gợi ý, mặt sau đáp án) | `PairSet` / `ItemList` | Có |
| 4 | **Speaking cards** | Rút bài ngẫu nhiên từ bộ bài xáo trộn (gợi ý thảo luận/nói) | `ItemList` / `PairSet` | Có |
| 5 | **Group sort** | Kéo thả từng mục vào đúng nhóm phân loại | `GroupSet` (2–8 groups × items) | Có |
| 6 | **Complete the sentence** | Điền từ vào chỗ trống (cloze) bằng kéo thả | `ClozeText` (sentence + masked blanks) | Có |
| 7 | **Spin the wheel** | Quay vòng quay ngẫu nhiên chọn mục tiếp theo (có thể loại bỏ sau khi quay) | `ItemList` | Không (công cụ lớp học) |
| 8 | **Unjumble** | Kéo thả sắp xếp lại các từ thành câu đúng thứ tự | `SentenceList` (ordered tokens) | Có |
| 9 | **Find the match** | Chạm nhanh vào đáp án khớp đang chạy/hiển thị để loại bỏ dần | `PairSet` / `QuestionSet` | Có |
| 10 | **Anagram** | Kéo thả các chữ cái lộn xộn để ghép lại thành từ/cụm từ | `WordList` (word + optional clue/image) | Có |
| 11 | **Gameshow quiz** | Trắc nghiệm dạng truyền hình có đếm ngược, quyền trợ giúp (50:50, x2...) và vòng thưởng | `QuestionSet` | Có |
| 12 | **Open the box** | Chạm mở lần lượt các hộp đánh số để hé lộ câu hỏi/nội dung bên trong | `ItemList` / `QuestionSet` | Không |

#### B. 22 Pro Templates (Mở khóa ở gói Pro)
| Nhóm | Danh sách Template |
| :--- | :--- |
| **Trắc nghiệm & Ngôn ngữ (8)** | `Type the answer`, `Spell the word`, `Image quiz`, `True or false`, `Hangman`, `Crossword`, `Wordsearch`, `Win or lose quiz` |
| **Game hành động / Arcade (5)** | `Maze chase` (kiểu Pac-Man chạy vào vùng đáp án đúng), `Airplane` (lái máy bay đâm vào đám mây đáp án đúng), `Balloon pop` (bắn bóng thả hàng đúng toa tàu), `Whack-a-mole` (đập chuột đáp án đúng), `Flying fruit` (chém/chạm trái cây đúng) |
| **Ghép cặp, Ghi nhớ & Phân loại (6)** | `Matching pairs` (lật cặp giống nhau), `Labelled diagram` (gắn nhãn lên tọa độ ảnh), `Flip tiles` (lật ô 2 mặt), `Watch and memorize`, `Pair or No Pair`, `Speed sorting` |
| **Sắp xếp, Công cụ & Sinh đề (3)** | `Rank order` (xếp thứ tự ưu tiên), `Word magnets` (ghép từ tự do trên bảng), `Maths generator` (sinh bài toán tự động theo phép tính/phạm vi) |

> *Ghi chú Printables:* Theo `/features`, có **20 định dạng phiếu in (Printables)** chuyển đổi trực tiếp từ hoạt động (như Worksheet trắc nghiệm, Matching sheet, Wordsearch grid, Crossword puzzle, Flashcards cắt thẻ, Anagram sheet, Labelled diagram sheet...), cho phép tùy chỉnh **font chữ** và **số bản in trên mỗi trang** rồi in trực tiếp hoặc xuất PDF.

### 5.2. Cơ chế chuyển đổi khuôn mẫu (Template Switching Compatibility Engine)
Một tính năng tạo lợi thế cạnh tranh lớn là **Switch template trong 1 cú nhấp**:
- Khi giáo viên xem một hoạt động, hệ thống đánh giá **Content Schema** hiện tại và trả về danh sách tất cả template tương thích (ví dụ: hoạt động *Quiz* `"IN, ON, UNDER"` có thể đổi trực tiếp sang `Gameshow quiz`, `Open the box`, `Spin the wheel`, `Anagram`, `Flash cards`, `Speaking cards`).
- **Quy tắc kiểm tra tương thích (Compatibility Rules):**
  1. *Kiểu dữ liệu cấu trúc:* `QuestionSet` chuyển đổi tự do giữa `Quiz`, `Gameshow quiz`, `Maze chase`, `Airplane`, `Open the box`, `Flash cards`... `PairSet` chuyển đổi giữa `Match up`, `Find the match`, `Matching pairs`, `Crossword`, `Flash cards`, `Flip tiles`...
  2. *Ràng buộc đa phương tiện (Media constraints):* Một số template chỉ nhận văn bản thuần (như `Wordsearch`, `Anagram`, `Hangman`) sẽ bị ẩn hoặc tự động trích phần text nếu item chỉ có ảnh.
  3. *Ngưỡng số lượng tối thiểu (Item count thresholds):* Ví dụ `Whack-a-mole` yêu cầu tối thiểu `≥ 5` mục đúng và `≥ 5` mục sai; `Group sort` yêu cầu `≥ 2` nhóm.
- **Lưu cấu hình:** Chuyển đổi khi xem chỉ thay đổi hiển thị tạm thời (preview); giáo viên sở hữu (hoặc đã đăng nhập nhấn `Set as default` / lưu) có thể đổi template mặc định của hoạt động.

### 5.3. Visual Styles (Themes), Fonts & Audio Engine
- Mỗi **Visual Style** là một gói tài nguyên tách rời khỏi logic game, bao gồm:
  - Ảnh nền tĩnh/động (`Underwater`, `Classroom`, `Classic`, `Clouds`, `Primary`, ...).
  - Style nút/thẻ đáp án, bảng màu HUD, hiệu ứng hạt/chuyển động (particle/transition).
  - Gói âm thanh (nhạc nền, tiếng click, tiếng đúng/sai, tiếng chiến thắng).
  - Bộ font đề xuất (đặc biệt style **Primary** dùng kiểu chữ giáo dục tiểu học cho Kindergarten/Key Stage 1).
- Người dùng có thể ghi đè riêng **Font** độc lập với Visual Style (vd: `Default`, `Primary`...) và bật/tắt âm thanh ngay trên thanh điều khiển canvas.

### 5.4. Activity Settings & Game Rules Engine
Quan sát đầy đủ trên tab **Activity settings** (mẫu Quiz):

| Nhóm cấu hình | Tham số | Tùy chọn / Hành vi |
| :--- | :--- | :--- |
| **Timer** | Chế độ đồng hồ | `None` / `Count up` (tính thời gian hoàn thành) / `Count down` (đặt phút:giây giới hạn). Template giáo viên dẫn lớp cho phép chỉnh timer trực tiếp khi đang chiếu. |
| **Pace control** | Tự chuyển câu | `Automatically proceed after marking` (bật/tắt tự chuyển sau khi chấm) |
| **Mastery** | Cơ chế học hiểu | `Allow single retry after incorrect answer` (cho thử lại 1 lần); `Show answers at end` (hiện đáp án sau khi xong) |
| **Anti-cheating** | Chống gian lận | `Shuffle question order` (trộn câu hỏi); `Shuffle answer order` (trộn đáp án); `Blur screen when activity is not in progress` *(nhãn `New` — làm mờ màn hình khi học sinh rời tab/tạm dừng)* |
| **Layout format** | Định dạng hiển thị | `Letters on answers` (`A, B, C` hoặc `None`) |
| **Activity mode** | Mạng chơi / Độ khó | Thanh trượt `Lives` (`Unlimited` hoặc `1`–`5` mạng); tốc độ/độ khó cho game arcade (như Maze chase, Airplane, Whack-a-mole) |

### 5.5. Chia sẻ, Cộng đồng & Nhúng (Sharing, Community & Embed)
1. **Quyền riêng tư (Visibility Lifecycle):**
   - Mọi hoạt động mới tạo mặc định ở trạng thái **Private** (chỉ tác giả thấy).
   - Tác giả bấm **Share → Make Public**: Bắt buộc/khuyến khích gắn thẻ **Age (Độ tuổi/Lớp)**, **Subject (Môn học)** và **Topic (Chủ đề)** → xuất bản lên thư viện `/community` và tạo URL chia sẻ công khai.
   - Giáo viên khác có thể bấm **Edit Content** trên bất kỳ hoạt động Public nào để **fork (tạo bản sao riêng)** vào `My Activities` và chỉnh sửa mà không ảnh hưởng bản gốc.
2. **Kênh chia sẻ:** Copy Link, mã QR, chia sẻ nhanh lên **Google Classroom**, Facebook, Pinterest.
3. **Embedding (`</> Embed`) & OEmbed API:**
   - Cung cấp 3 dạng mã HTML nhúng:
     1. **Small icon** (biểu tượng nhỏ mở liên kết).
     2. **Thumbnail** (ảnh xem trước có nút bấm).
     3. **IFrame** (chơi trực tiếp ngay trong blog/LMS như Moodle, Canvas, Google Sites, hỗ trợ mở rộng toàn màn hình).
   - Hỗ trợ nhúng kèm chế độ **Assignment** để vẫn thu thập điểm học sinh ngay khi chơi trên web ngoài.
   - Hỗ trợ chuẩn **OEmbed API** (`/oembed`) cho các hệ thống CMS tự động nhận diện link Wordwall.

### 5.6. Giao bài tập học sinh (Student Assignments & Results)
- Hỗ trợ **28 / 34 templates** có cơ chế hoàn thành/tính điểm (loại trừ các công cụ giáo viên dẫn lớp không chấm điểm như `Spin the wheel`, `Speaking cards`...).
- **Cấu hình khi bấm `Set Assignment`:**
  - Đặt tiêu đề bài giao (mặc định theo tên hoạt động).
  - Yêu cầu định danh học sinh: `Enter name` (nhập tên) hoặc `Anonymous` (ẩn danh).
  - Đặt hạn nộp (`Deadline`: None hoặc ngày/giờ cụ thể).
  - Tùy chọn sau khi làm xong: Hiện đáp án (`Show answers`), Hiện bảng xếp hạng (`Leaderboard`), Cho phép chơi lại (`Start again`).
- **Kết quả (`My Results`):** Tự động ghi nhận điểm số, thời gian hoàn thành, đáp án từng câu và tổng hợp theo lớp; cho phép giáo viên xem, đóng bài giao hoặc xóa kết quả.

### 5.7. Ma trận phân quyền & Gói cước (Entitlement & Feature Gating)

| Tính năng / Giới hạn | Guest | Basic (Free) | Standard | Pro | School Plan |
| :--- | :---: | :---: | :---: | :---: | :---: |
| Chơi hoạt động qua link công khai / Assignment | Có | Có | Có | Có | Có |
| Số lượng hoạt động được tạo | `0` | Tối đa `3` | Không giới hạn | Không giới hạn | Không giới hạn / GV |
| Số Interactive Templates | Xem | `12` Standard | `12` Standard | `34` (12 Std + 22 Pro) | Theo tier Std / Pro |
| Switch template | Xem thử | Có (trong 12) | Có (trong 12) | Có (trong 34) | Theo tier |
| Đổi Visual Style & Fonts | Bị khóa (Login) | Có | Có | Có | Có |
| Tìm kiếm thư viện 30M+ Community | Bị khóa (Sub) | Bị khóa (Sub) | Không giới hạn | Không giới hạn | Không giới hạn |
| Edit Content (Fork hoạt động công khai) | Bị khóa (Login) | Có (tính vào quota 3) | Không giới hạn | Không giới hạn | Không giới hạn |
| **Generate With AI** | Không | Không | Có | Có | Có |
| Tùy chỉnh **Activity settings** (Timer/Lives/Anti-cheat) | Bị khóa (Sub) | Cơ bản / Hạn chế | Đầy đủ | Đầy đủ | Đầy đủ |
| **Print worksheet & Download PDF** | Bị khóa (Sub) | Không | Không giới hạn | Không giới hạn | Không giới hạn |
| Giao Assignment & xem `My Results` | Không | Có | Có | Có | Có |
| Embed (Icon / Thumbnail / IFrame) | Bị khóa (Login) | Có | Có | Có | Có |
| Quyền truy cập sớm template mới | Không | Không | Không | Có | Gói Pro |
| Quản lý nhiều giáo viên / Licence key | Không | Không | Không | Không | Có (`1`–`50+` seats) |

---

## 6. Kiến trúc kỹ thuật & Mô hình dữ liệu đề xuất (Technical Blueprint)

### 6.1. Luồng nghiệp vụ đầu-cuối (Core Lifecycle Flow)

```mermaid
sequenceDiagram
    actor T as Teacher
    participant FE as Web App / Game Engine
    participant API as Backend API
    participant AI as AI Generator
    actor S as Student

    T->>FE: Chọn Template + Nhập nội dung (hoặc gửi Prompt/File)
    opt Generate With AI (Standard/Pro)
        FE->>API: POST /api/v1/ai/generate
        API->>AI: Sinh cấu trúc ContentJSON theo Template Schema
        AI-->>FE: Trả về danh sách câu hỏi/cặp từ nháp
    end
    T->>FE: Nhấn Done (Lưu hoạt động)
    FE->>API: POST /api/v1/activities (ContentJSON + TemplateId + ThemeId + Settings)
    API-->>FE: Trả về Activity URL (/resource/:id/:slug)

    T->>FE: Switch Template / Đổi Visual Style / Print PDF
    FE->>API: Kiểm tra Compatibility Engine hoặc render PDF
    
    T->>FE: Set Assignment (cấu hình Deadline, Enter Name, Anti-cheat)
    FE->>API: POST /api/v1/activities/:id/assignments
    API-->>T: Trả về Assignment Link / QR / Embed Code

    S->>FE: Mở /play/:assignmentCode -> Nhập tên -> Chơi trên Canvas
    FE->>API: POST /api/v1/assignments/:code/submissions (Answers, Score, TimeMs)
    API-->>T: Cập nhật realtime vào My Results & Leaderboard
```

### 6.2. Sơ đồ thực thể dữ liệu cốt lõi (ER Diagram)

```mermaid
erDiagram
    USERS ||--o{ ACTIVITIES : creates
    USERS ||--o{ FOLDERS : owns
    USERS ||--o| SUBSCRIPTIONS : has
    SCHOOL_LICENSES ||--o{ USERS : assigns
    FOLDERS ||--o{ ACTIVITIES : organizes
    TEMPLATES ||--o{ ACTIVITIES : default_template
    VISUAL_STYLES ||--o{ ACTIVITIES : default_style
    ACTIVITIES ||--o{ ACTIVITY_TAGS : tagged_with
    TAGS ||--o{ ACTIVITY_TAGS : categorizes
    ACTIVITIES ||--o{ LIKES : receives
    ACTIVITIES ||--o{ BOOKMARKS : saved_by
    ACTIVITIES ||--o{ ASSIGNMENTS : spawns
    ASSIGNMENTS ||--o{ SUBMISSIONS : collects

    USERS {
        uuid id PK
        string email UK
        string display_name
        string password_hash
        string oauth_provider
        string country_code
        string locale
        string plan_tier
        boolean is_verified_creator
        timestamp created_at
    }

    ACTIVITIES {
        uuid id PK
        uuid owner_id FK
        uuid folder_id FK
        uuid forked_from_id FK
        string title
        string slug
        string schema_type
        jsonb content_json
        string default_template_key FK
        string default_visual_style_key FK
        string font_key
        jsonb settings_json
        string visibility
        int like_count
        int play_count
        timestamp updated_at
    }

    TEMPLATES {
        string key PK
        string name
        string tier_required
        string supported_schemas
        boolean supports_assignment
        boolean supports_printable
        boolean supports_leaderboard
        jsonb constraints_json
    }

    ASSIGNMENTS {
        uuid id PK
        uuid activity_id FK
        uuid teacher_id FK
        string access_code UK
        string title
        string template_key
        string visual_style_key
        jsonb locked_settings_json
        string registration_mode
        timestamp deadline_at
        string status
    }

    SUBMISSIONS {
        uuid id PK
        uuid assignment_id FK
        string student_name
        int score
        int max_score
        int duration_ms
        jsonb item_responses_json
        timestamp submitted_at
    }
```

### 6.3. Thiết kế Content Schema linh hoạt (JSON) cho 1-Click Switch Template
Để hỗ trợ chuyển đổi mượt giữa các template, phần `content_json` nên chuẩn hóa theo `schema_type` (ví dụ `QUESTION_SET`, `PAIR_SET`, `GROUP_SET`, `ITEM_LIST`, `CLOZE_TEXT`, `DIAGRAM_POINTS`), kết hợp một lớp **Adapter / Mapper** ở phía Game Engine:

```json
{
  "schemaType": "QUESTION_SET",
  "instruction": "Choose the correct preposition.",
  "items": [
    {
      "id": "q1",
      "prompt": {
        "text": "Where is the ball? It's _____ the table.",
        "imageUrl": "https://cdn.example.com/media/ball-under-table.webp",
        "audioUrl": null
      },
      "options": [
        { "id": "a", "text": "IN", "isCorrect": false },
        { "id": "b", "text": "ON", "isCorrect": false },
        { "id": "c", "text": "UNDER", "isCorrect": true }
      ]
    }
  ]
}
```
- **Chuyển sang `Quiz` / `Gameshow quiz`:** Đọc trực tiếp `prompt` + `options`.
- **Chuyển sang `Flash cards` / `Open the box`:** Mặt trước = `prompt`, mặt sau = option có `isCorrect: true`.
- **Chuyển sang `Spin the wheel` / `Speaking cards`:** Lấy danh sách `prompt` làm các lát quay / lá bài.
- **Chuyển sang `Anagram`:** Lấy đáp án text duy nhất làm chuỗi xáo trộn ký tự, `prompt` làm gợi ý.

### 6.4. Khuyến nghị Stack & Lưu ý Bảo mật / Tuân thủ
- **Frontend (Next.js App Router + TypeScript + Canvas/WebGL Game Engine):**
  - SSR/ISR cho Marketing, Template SEO pages và Community pages (tối ưu LCP < 2.5s).
  - Tách **Interactive Game Runtime** thành module client độc lập (Canvas 2D / PixiJS / Konva hoặc React + SVG cho template dạng thẻ/kéo thả) nạp động (`dynamic import`) theo `templateKey` và `themeKey` để giữ bundle nhẹ.
  - Printable PDF Engine dùng mẫu HTML/CSS chuẩn `@media print` hoặc server-side headless PDF renderer (Playwright/Typst/WeasyPrint) xuất PDF sắc nét theo cấu hình font và số bản/trang.
- **Backend (Spring Boot / REST `/api/v1/...` + PostgreSQL + Object Storage CDN + Full-Text Search):**
  - Full-text search (OpenSearch / Elasticsearch / Meilisearch) cho thư viện hàng chục triệu hoạt động Community theo `locale`, `age_tag`, `subject_tag`, `template_key`.
  - **Bảo mật & Quyền riêng tư học đường (COPPA / FERPA):**
    - Học sinh làm bài qua Assignment không cần thu thập email/PII; tách riêng dữ liệu submissions theo quyền sở hữu của giáo viên (`@PreAuthorize` + ownership check chống IDOR).
    - Kiểm tra Entitlement (quota 3 hoạt động, quyền Search/Print/AI/Pro templates) bắt buộc tại tầng Backend Service, không chỉ ẩn UI ở Frontend.
    - Chống XSS trên nội dung do giáo viên nhập và chống clickjacking bằng header `Content-Security-Policy` (chỉ cho phép `frame-ancestors *` trên route `/embed/:id`, khóa chặt ở các route quản trị tài khoản).
    - Rate limit cho endpoints Submission, AI Generation, Login và Search.

---

## 7. Ghi chú phạm vi kiểm chứng (Verification Notes)
- **Đã quan sát & kiểm chứng trực tiếp trên `https://www.wordwall.net/`:**
  - Desktop (`1440×900`): `/`, `/features`, `/community`, `/resource/22992064/in-on-under` (bao gồm bấm `Play` vào fullscreen gameplay HUD, mở `Show all` của Switch template, bấm `Print worksheet`, xem các tab `Activity settings` / `Leaderboard` / `Assignments`), `/about/template/quiz`, `/about/template/match`, `/price-plans`, `/price-plans/school`, `/account/login`, `/account/basicsignup`, `/about`.
  - Mobile (`390×844`): `/` (blue header, slide-over drawer, stacked cards, mobile footer) và `/resource/22992064/in-on-under` (full-bleed canvas, `More` dropdown, Leaderboard mở trực tiếp, Switch template 2 cột, ẩn Visual style).
- **Chưa kiểm chứng trực tiếp UI (đã đánh dấu `[Post-Login Spec]`):** Màn hình sau đăng nhập (`Activity Editor`, `My Activities`, `My Results`, giao diện modal `Generate With AI` và hộp thoại cài đặt in PDF) do không thực hiện đăng nhập tài khoản trong phiên khảo sát; các đặc tả chức năng tương ứng được tổng hợp chính xác từ tài liệu `/features` và `/about/template/quiz` của chính Wordwall.
