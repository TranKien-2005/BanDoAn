/**
 * VNPAY HELPER - Tiện ích tích hợp VNPay
 * Xử lý: tạo URL thanh toán, xác thực callback, mã hóa
 */

import crypto from 'crypto';
import querystring from 'querystring';

// Sắp xếp object theo key
function sortObject(obj) {
    let sorted = {};
    let str = [];
    let key;
    for (key in obj) {
        if (obj.hasOwnProperty(key)) {
            str.push(key);
        }
    }
    str.sort();
    for (key = 0; key < str.length; key++) {
        sorted[str[key]] = obj[str[key]];
    }
    return sorted;
}

// Tạo secure hash
export function createSecureHash(params, secretKey) {
    const sortedParams = sortObject(params);
    const signData = querystring.stringify(sortedParams, { encode: false });
    const hmac = crypto.createHmac('sha512', secretKey);
    const signed = hmac.update(Buffer.from(signData, 'utf-8')).digest('hex');
    return signed;
}

// Verify secure hash
export function verifySecureHash(params, secureHash, secretKey) {
    const sortedParams = sortObject(params);
    const signData = querystring.stringify(sortedParams, { encode: false });
    const hmac = crypto.createHmac('sha512', secretKey);
    const signed = hmac.update(Buffer.from(signData, 'utf-8')).digest('hex');
    return signed === secureHash;
}

export { sortObject };
