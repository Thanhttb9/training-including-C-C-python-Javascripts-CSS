export const DEFAULT_IDE_FILES = {
  "main.c": `#include <stdio.h>
#include <stdlib.h>

// Bai tap C thuan (TDTU Nam 1): Tinh tong & kiem tra cap phat dong
int main() {
    int n;
    if (scanf("%d", &n) != 1 || n <= 0) n = 5;

    int *arr = (int *)malloc(n * sizeof(int));
    if (!arr) return 1;

    long long sum = 0;
    for (int i = 0; i < n; ++i) {
        arr[i] = i + 1;
        sum += arr[i];
    }

    printf("Tong 1..%d = %lld\\n", n, sum);
    free(arr);
    return 0;
}`,
  "file_io.c": `#include <stdio.h>

// Mau doc input.txt va ghi output.txt chuan bai tap TDTU
int main() {
    FILE *fin = fopen("input.txt", "r");
    FILE *fout = fopen("output.txt", "w");
    if (!fin || !fout) return 1;

    int a = 0, b = 0;
    if (fscanf(fin, "%d %d", &a, &b) == 2) {
        fprintf(fout, "Ket qua a + b = %d\\n", a + b);
        printf("Da ghi ket qua vao output.txt thanh cong!\\n");
    } else {
        fprintf(fout, "-1\\n");
    }

    fclose(fin);
    fclose(fout);
    return 0;
}`,
  "matrix.cpp": `#include <iostream>
#include <vector>
using namespace std;

// Dai so tuyen tinh ung dung: Nhan 2 ma tran vuong 2x2
int main() {
    vector<vector<int>> A = {{1, 2}, {3, 4}};
    vector<vector<int>> B = {{5, 6}, {7, 8}};
    vector<vector<int>> C(2, vector<int>(2, 0));

    for (int i = 0; i < 2; ++i)
        for (int j = 0; j < 2; ++j)
            for (int k = 0; k < 2; ++k)
                C[i][j] += A[i][k] * B[k][j];

    cout << "C[0][0]=" << C[0][0] << ", C[1][1]=" << C[1][1] << "\\n";
    return 0;
}`,
  "solver.py": `import numpy as np

# Khu Gauss / Giai he phuong trinh tuyen tinh Ax = b
A = np.array([
    [3.0,  2.0, -1.0],
    [2.0, -2.0,  4.0],
    [-1.0, 0.5, -1.0]
])
b = np.array([1.0, -2.0, 0.0])

x = np.linalg.solve(A, b)
print("Hang ma tran A:", np.linalg.matrix_rank(A))
print("Nghiem he phuong trinh x =", np.round(x, 4))`,
  "systolic_mac.sv": `module systolic_mac (
    input  logic clk,
    input  logic rst_n,
    input  logic signed [7:0] a_in,
    input  logic signed [7:0] b_in,
    output logic signed [15:0] acc_out
);
    always_ff @(posedge clk or negedge rst_n) begin
        if (!rst_n)
            acc_out <= 16'sd0;
        else
            acc_out <= acc_out + (a_in * b_in);
    end
endmodule`,
  ".vscode/tasks.json": `{
  "version": "2.0.0",
  "tasks": [
    {
      "label": "GCC Build & Run C17 (macOS/Linux)",
      "type": "shell",
      "command": "gcc -O2 -Wall -Wextra -std=c17 \${file} -o \${fileDirname}/\${fileBasenameNoExtension} && \${fileDirname}/\${fileBasenameNoExtension}",
      "group": { "kind": "build", "isDefault": true }
    }
  ]
}`
};

export const FEATURE_CATALOG = [
  "Lọc lộ trình 36 tháng theo năm", "Chuyển đổi chế độ Thẻ / Bảng", "Ghi chú kỹ thuật từng tháng", "Theo dõi tiến độ 4 trụ cột", "Xuất sao lưu JSON",
  "Nhập phục hồi JSON", "Đồng bộ SQLite Backend", "Đếm ngược 149 tín chỉ TDTU", "Hồ sơ học bổng Thanh Hoa", "Bản đồ tài sản 50 tỷ VNĐ",
  "Giáo trình 3 tầng Nhúng", "Giáo trình 3 tầng Robotics", "Giáo trình 3 tầng AI", "Giáo trình 3 tầng Bán dẫn", "Modal Đọc Sâu (Deep-Dive)",
  "Sơ đồ khối ASCII kiến trúc", "Kho mã mẫu chuẩn công nghiệp", "Chủ đề bắt buộc phải biết 4 ngành", "Cảnh báo bẫy kỹ thuật thực chiến", "Từ điển 24+ thuật ngữ chuyên ngành",
  "Sơ đồ hợp nhất 4-in-1 Zynq SoC", "Luồng dữ liệu byte-level", "Tính ngân sách độ trễ End-to-End", "Tính tần số vòng lặp điều khiển", "Danh mục phần cứng BOM theo năm",
  "Tối ưu chi phí linh kiện sinh viên", "Kiến trúc giao tiếp UART/CAN/AXI4", "Phân tích bottleneck CPU vs FPGA", "Đồng thiết kế HW/SW Co-design", "Chuẩn hóa Khóa luận tốt nghiệp",
  "Đồng hồ Deep Work Pomodoro", "Quản lý Daily Top 3 mục tiêu", "Lưu trạng thái tự động LocalStorage", "Phím tắt điều hướng nhanh", "Ghim tối đa 8 tính năng lên Sidebar",
  "Tùy chỉnh nhiệm vụ hằng ngày", "Chế độ tập trung không phân tâm", "Đánh dấu hoàn thành từng tháng", "Thống kê tỷ lệ hoàn thành tổng", "Kiểm tra kết nối Server thời gian thực",
  "Active Recall Flashcards", "Lật thẻ câu hỏi / đáp án", "Chuyển thẻ tiến / lùi mượt mà", "Bộ câu hỏi Toán & Big-O năm nhất", "Bộ câu hỏi STM32 & FreeRTOS",
  "Bộ câu hỏi ROS 2 & SLAM", "Bộ câu hỏi PyTorch & TensorRT", "Bộ câu hỏi SystemVerilog & STA", "Tạo câu hỏi ôn tập tự động", "Kiểm tra kiến thức trước kỳ thi",
  "Máy tính PWM Timer STM32", "Tính chu kỳ xung Servo/Motor", "Tính dung lượng lượng tử hóa AI", "So sánh FP32 / FP16 / INT8 / INT4", "Ước lượng độ phức tạp Big-O tĩnh",
  "Phát hiện rò rỉ bộ nhớ malloc/free", "Kiểm tra hàm nguy hiểm gets()", "Đếm số dòng lệnh thực tế (LOC)", "Mô phỏng bộ lọc Kalman 1D", "Tính định thức & hệ phương trình",
  "Giao diện VS Code Dark Modern", "Cây thư mục đa ngôn ngữ", "Tạo tệp mã nguồn mới trực tiếp", "Tải tệp code về MacBook", "Đánh số dòng đồng bộ con trỏ",
  "Theo dõi vị trí dòng & cột (Ln/Col)", "Truyền dữ liệu STDIN / input.txt", "Biên dịch GCC C17 thật qua Python", "Biên dịch G++ C++20 thật qua Python", "Thực thi Python NumPy/SymPy thật",
  "Theo dõi GPA & 149 TC TDTU", "Quản lý học phần Hè năm 2", "Lộ trình tiếng Trung HSK 1 → HSK 5", "Quản lý đề tài NCKH sinh viên", "Chuẩn bị bài báo hội nghị IEEE",
  "Danh sách giáo sư mục tiêu Thanh Hoa", "Portfolio GitHub chuẩn kỹ sư R&D", "Cấu hình .vscode/tasks.json macOS", "Phím tắt Ctrl+Enter chạy code", "Bảng cảnh báo lỗi PROBLEMS",
  "Mô phỏng lãi kép 9 năm tới tuổi 30", "Tính vốn hạt giống đại học", "Phân bổ thu nhập R&D quốc tế", "Mô hình đòn bẩy cổ phần Equity", "Kế hoạch quỹ dự phòng phần cứng",
  "Split-Panel Trợ lý AI nổi", "Gợi ý câu lệnh nhanh theo ngữ cảnh", "Gia sư Deep-Think 4 ngành", "Tìm kiếm toàn văn 100 tính năng", "Lọc tính năng theo 10 nhóm",
  "Kiến trúc Polyglot 10 tệp tách biệt", "Cầu nối REST API FastAPI", "Lưu trữ bền vững SQLite3", "Xử lý lỗi biên dịch GCC chi tiết", "Hỗ trợ đọc/ghi tệp input.txt/output.txt",
  "Tối ưu hóa hiệu năng render DOM", "Giao diện tương thích màn hình nhỏ", "Đóng Modal nhanh bằng phím ESC", "Tự động khôi phục phiên làm việc", "Hệ điều hành học tập cá nhân APEX OS"
];
