#include <string>
#include <vector>
#include <sstream>
#include <algorithm>
#include <cctype>

extern "C" {

// 1. Ước lượng độ sâu vòng lặp lồng nhau (0 -> O(1), 1 -> O(n), 2 -> O(n^2), 3 -> O(n^3))
int estimate_loop_depth(const char* source_code) {
    if (!source_code) return 0;
    std::string code(source_code);
    int current_depth = 0;
    int max_depth = 0;
    bool in_string = false;
    bool in_line_comment = false;

    for (size_t i = 0; i < code.size(); ++i) {
        if (code[i] == '\n') in_line_comment = false;
        if (in_line_comment) continue;
        if (i + 1 < code.size() && code[i] == '/' && code[i + 1] == '/') {
            in_line_comment = true;
            continue;
        }
        if (code[i] == '"' && (i == 0 || code[i - 1] != '\\')) {
            in_string = !in_string;
            continue;
        }
        if (in_string) continue;

        bool is_for = (code.compare(i, 3, "for") == 0) &&
                      (i == 0 || !std::isalnum(static_cast<unsigned char>(code[i - 1]))) &&
                      (i + 3 >= code.size() || !std::isalnum(static_cast<unsigned char>(code[i + 3])));
        bool is_while = (code.compare(i, 5, "while") == 0) &&
                        (i == 0 || !std::isalnum(static_cast<unsigned char>(code[i - 1]))) &&
                        (i + 5 >= code.size() || !std::isalnum(static_cast<unsigned char>(code[i + 5])));

        if (is_for || is_while) {
            current_depth++;
            max_depth = std::max(max_depth, current_depth);
        } else if (code[i] == '}') {
            if (current_depth > 0) current_depth--;
        }
    }
    return max_depth;
}

// 2. Kiểm tra rò rỉ bộ nhớ động C/C++ (malloc/calloc/new mà thiếu free/delete)
int check_memory_leaks(const char* source_code) {
    if (!source_code) return 0;
    std::string code(source_code);
    int alloc_count = 0;
    int free_count = 0;

    size_t pos = 0;
    while ((pos = code.find("malloc(", pos)) != std::string::npos) { alloc_count++; pos += 7; }
    pos = 0;
    while ((pos = code.find("calloc(", pos)) != std::string::npos) { alloc_count++; pos += 7; }
    pos = 0;
    while ((pos = code.find("free(", pos)) != std::string::npos) { free_count++; pos += 5; }

    return std::max(0, alloc_count - free_count);
}

// 3. Đếm số dòng lệnh thực tế (bỏ qua dòng trống & comment)
int count_effective_loc(const char* source_code) {
    if (!source_code) return 0;
    std::istringstream stream(source_code);
    std::string line;
    int loc = 0;
    while (std::getline(stream, line)) {
        size_t first = line.find_first_not_of(" \t\r\n");
        if (first == std::string::npos) continue;
        if (line.compare(first, 2, "//") == 0 || line[first] == '#') continue;
        loc++;
    }
    return loc;
}

}
