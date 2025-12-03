// VNPay Configuration
const vnpayConfig = {
    vnp_TmnCode: 'CWTF5ICR', // Terminal ID chính xác
    vnp_HashSecret: 'O4HJFEELK3671LW16GPH5T95IZ2LINMK', // Secret Key chính xác
    vnp_Url: 'https://sandbox.vnpayment.vn/paymentv2/vpcpay.html', // URL thanh toán test
    vnp_ReturnUrl: 'http://localhost:5174/verify', // URL return về frontend
};

export default vnpayConfig;
