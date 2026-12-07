#include <math.h>
#include <stdint.h>

// Biên dịch sang WebAssembly:
// emcc core_cpp/physics_math.c core_cpp/code_analyzer.cpp -O3 -s EXPORTED_FUNCTIONS='["_calc_stm32_pwm","_kalman_step","_calc_quant_size_mb","_estimate_loop_depth"]' -s EXPORTED_RUNTIME_METHODS='["ccall","cwrap"]' -o frontend/js/core_wasm.js

double calc_stm32_pwm(double f_clk_mhz, uint32_t psc, uint32_t arr) {
    if (psc == 0 && arr == 0) return 0.0;
    return (f_clk_mhz * 1000000.0) / ((double)(psc + 1) * (double)(arr + 1));
}

double kalman_step(double measurement, double est, double err_est, double err_mea, double q) {
    err_est += q;
    double kalman_gain = err_est / (err_est + err_mea);
    return est + kalman_gain * (measurement - est);
}

// Tính dung lượng mô hình AI (MB) sau lượng tử hóa (FP32=32, FP16=16, INT8=8, INT4=4)
double calc_quant_size_mb(double params_millions, uint8_t bits) {
    return (params_millions * 1000000.0 * ((double)bits / 8.0)) / (1024.0 * 1024.0);
}
