import type { TestContent } from "./content";
import type { AnswerKey } from "./exam";

// Đề mẫu để chạy thử giao diện. Giáo viên sẽ tải đề thật ở trang giáo viên.
export const DEMO_CONTENT: TestContent = {
  kind: "latex",
  parts: {
    1: [
      { stem: "Nghiệm của phương trình $\\log_2(x-1)=1$ là", choices: ["$x=5$", "$x=3$", "$x=2$", "$x=4$"] },
      { stem: "Cho hình lập phương $ABCD.A'B'C'D'$. Vectơ nào sau đây bằng vectơ $\\overrightarrow{AB}$?", choices: ["$\\overrightarrow{CD}$", "$\\overrightarrow{D'C'}$", "$\\overrightarrow{AA'}$", "$\\overrightarrow{AD}$"] },
      { stem: "Cho hai biến cố độc lập $A$ và $B$ có $P(A)=0{,}5$ và $P(B)=0{,}4$. Giá trị của $P(AB)$ bằng", choices: ["$0{,}9$", "$0{,}1$", "$0{,}2$", "$0{,}8$"] },
      { stem: "Tiệm cận ngang của đồ thị hàm số $y=\\dfrac{2x+1}{x-1}$ là đường thẳng", choices: ["$y=-1$", "$y=1$", "$y=2$", "$x=1$"] },
      { stem: "Cho $\\displaystyle\\int f(x)\\,dx=\\sin x+C$. Khẳng định nào sau đây đúng?", choices: ["$f(x)=-\\cos x$", "$f(x)=\\cos x$", "$f(x)=-\\sin x$", "$f(x)=\\sin x$"] },
      { stem: "Tập nghiệm của bất phương trình $3^x>9$ là", choices: ["$(-\\infty;2)$", "$(2;+\\infty)$", "$(3;+\\infty)$", "$(0;2)$"] },
      { stem: "Cho cấp số cộng $(u_n)$ có $u_1=3$ và công sai $d=2$. Giá trị của $u_5$ bằng", choices: ["$11$", "$13$", "$9$", "$10$"] },
      { stem: "Trong không gian $Oxyz$, cho $\\vec a=(1;2;-2)$. Độ dài của $\\vec a$ bằng", choices: ["$9$", "$5$", "$3$", "$\\sqrt5$"] },
      { stem: "Đạo hàm của hàm số $y=e^{2x}$ là", choices: ["$y'=e^{2x}$", "$y'=2xe^{2x-1}$", "$y'=\\dfrac{e^{2x}}{2}$", "$y'=2e^{2x}$"] },
      { stem: "Giá trị của $\\displaystyle\\int_0^1 2x\\,dx$ bằng", choices: ["$1$", "$2$", "$\\dfrac12$", "$0$"] },
      { stem: "Trong không gian $Oxyz$, mặt phẳng $(P): 2x-y+3z-1=0$ có một vectơ pháp tuyến là", choices: ["$(2;1;3)$", "$(2;-1;-1)$", "$(2;-1;3)$", "$(-1;3;-1)$"] },
      { stem: "Mẫu số liệu $2;\\ 4;\\ 4;\\ 6;\\ 9$ có trung vị bằng", choices: ["$4$", "$5$", "$6$", "$4{,}5$"] },
    ],
    2: [
      {
        stem: "Cho hàm số $f(x)=x^3-3x+2$.",
        statements: [
          "$f'(x)=3x^2-3$.",
          "Hàm số đồng biến trên khoảng $(-1;1)$.",
          "Hàm số đạt cực tiểu tại $x=1$.",
          "Giá trị lớn nhất của $f(x)$ trên đoạn $[0;2]$ bằng $4$.",
        ],
      },
      {
        stem: "Một hộp có $5$ viên bi đỏ và $3$ viên bi xanh. Lấy ngẫu nhiên đồng thời $2$ viên bi.",
        statements: [
          "Số cách lấy là $C_8^2=28$.",
          "Xác suất lấy được $2$ bi đỏ là $\\dfrac{5}{14}$.",
          "Xác suất lấy được $2$ bi khác màu là $\\dfrac{1}{2}$.",
          "Xác suất lấy được ít nhất $1$ bi xanh lớn hơn $0{,}7$.",
        ],
      },
      {
        stem: "Trong không gian $Oxyz$, cho điểm $A(1;2;3)$ và mặt phẳng $(P): x+2y+2z-2=0$.",
        statements: [
          "Điểm $A$ không thuộc $(P)$.",
          "Khoảng cách từ $A$ đến $(P)$ bằng $9$.",
          "Đường thẳng qua $A$ vuông góc với $(P)$ có vectơ chỉ phương $(1;2;2)$.",
          "Hình chiếu vuông góc của $A$ lên $(P)$ là $(0;0;1)$.",
        ],
      },
      {
        stem: "Một vật chuyển động với vận tốc $v(t)=3t^2+2t$ (m/s), $t$ tính bằng giây.",
        statements: [
          "Gia tốc của vật tại thời điểm $t=1$ là $8$ m/s².",
          "Quãng đường vật đi được trong $2$ giây đầu là $12$ m.",
          "Vận tốc của vật giảm dần theo thời gian khi $t>0$.",
          "Quãng đường vật đi được từ giây thứ $1$ đến giây thứ $3$ là $34$ m.",
        ],
      },
    ],
    3: [
      { stem: "Tính giá trị của biểu thức $\\log_3 81-\\log_2 8$." },
      { stem: "Cho hình chóp $S.ABCD$ có đáy là hình vuông cạnh $3$, $SA$ vuông góc với đáy và $SA=4$. Tính thể tích khối chóp." },
      { stem: "Tính $\\displaystyle\\int_1^2 (2x-1)\\,dx$." },
      { stem: "Một xạ thủ bắn trúng mục tiêu với xác suất $0{,}8$. Xạ thủ bắn $2$ phát độc lập. Tính xác suất để cả hai phát đều trượt (viết dưới dạng số thập phân)." },
      { stem: "Tìm giá trị nhỏ nhất của hàm số $y=x^2-4x+1$ trên $\\mathbb R$." },
      { stem: "Một bể nước dạng hình hộp chữ nhật có kích thước $2$ m, $1{,}5$ m và $1{,}2$ m. Tính thể tích của bể (đơn vị m³, viết dưới dạng số thập phân)." },
    ],
  },
};

export const DEMO_KEY: AnswerKey = {
  p1: ["B", "B", "C", "C", "B", "B", "A", "C", "D", "A", "C", "A"],
  p2: [
    [true, false, true, true],
    [true, true, false, false],
    [true, false, true, true],
    [true, true, false, true],
  ],
  p3: ["1", "12", "2", "0,04", "-3", "3,6"],
};
