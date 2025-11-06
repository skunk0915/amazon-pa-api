require('dotenv').config();
const crypto = require('crypto');
const axios = require('axios');

// Amazon PA-API設定
const config = {
  accessKey: process.env.AWS_ACCESS_KEY_ID,
  secretKey: process.env.AWS_SECRET_ACCESS_KEY,
  associateTag: process.env.ASSOCIATE_TAG,
  region: process.env.AWS_REGION || 'us-west-2',
  host: process.env.PA_API_HOST || 'webservices.amazon.co.jp',
  endpoint: '/paapi5/searchitems'
};

// SHA256ハッシュを生成
function sha256(data) {
  return crypto.createHash('sha256').update(data, 'utf8').digest();
}

// HMACを生成
function hmac(key, data) {
  return crypto.createHmac('sha256', key).update(data, 'utf8').digest();
}

// 署名キーを生成
function getSignatureKey(key, dateStamp, regionName, serviceName) {
  const kDate = hmac('AWS4' + key, dateStamp);
  const kRegion = hmac(kDate, regionName);
  const kService = hmac(kRegion, serviceName);
  const kSigning = hmac(kService, 'aws4_request');
  return kSigning;
}

// AWS署名バージョン4を生成
function createSignature(method, uri, queryString, headers, payload, secretKey, date, region) {
  const dateStamp = date.toISOString().slice(0, 10).replace(/-/g, '');
  const amzDate = date.toISOString().replace(/[:-]|\.\d{3}/g, '');

  // 正規化されたリクエストを作成
  const canonicalHeaders = Object.keys(headers)
    .sort()
    .map(key => `${key.toLowerCase()}:${headers[key].trim()}\n`)
    .join('');

  const signedHeaders = Object.keys(headers)
    .sort()
    .map(key => key.toLowerCase())
    .join(';');

  const payloadHash = sha256(payload).toString('hex');

  const canonicalRequest = [
    method,
    uri,
    queryString,
    canonicalHeaders,
    signedHeaders,
    payloadHash
  ].join('\n');

  // 署名文字列を作成
  const credentialScope = `${dateStamp}/${region}/ProductAdvertisingAPI/aws4_request`;
  const stringToSign = [
    'AWS4-HMAC-SHA256',
    amzDate,
    credentialScope,
    sha256(canonicalRequest).toString('hex')
  ].join('\n');

  // 署名を計算
  const signingKey = getSignatureKey(secretKey, dateStamp, region, 'ProductAdvertisingAPI');
  const signature = hmac(signingKey, stringToSign).toString('hex');

  return {
    signature,
    amzDate,
    credentialScope,
    signedHeaders
  };
}

// 本を検索して表紙画像URLを取得
async function searchBookCover(bookTitle) {
  const payload = JSON.stringify({
    Keywords: bookTitle,
    Resources: [
      'Images.Primary.Large',
      'Images.Primary.Medium',
      'ItemInfo.Title'
    ],
    SearchIndex: 'Books',
    ItemCount: 1,
    PartnerTag: config.associateTag,
    PartnerType: 'Associates',
    Marketplace: process.env.MARKETPLACE || 'www.amazon.co.jp'
  });

  const now = new Date();
  const headers = {
    'content-encoding': 'amz-1.0',
    'content-type': 'application/json; charset=utf-8',
    'host': config.host,
    'x-amz-target': 'com.amazon.paapi5.v1.ProductAdvertisingAPIv1.SearchItems'
  };

  const signatureData = createSignature(
    'POST',
    config.endpoint,
    '',
    headers,
    payload,
    config.secretKey,
    now,
    config.region
  );

  headers['Authorization'] = `AWS4-HMAC-SHA256 Credential=${config.accessKey}/${signatureData.credentialScope}, SignedHeaders=${signatureData.signedHeaders}, Signature=${signatureData.signature}`;
  headers['X-Amz-Date'] = signatureData.amzDate;

  try {
    const response = await axios.post(
      `https://${config.host}${config.endpoint}`,
      payload,
      { headers }
    );

    if (response.data.SearchResult && response.data.SearchResult.Items && response.data.SearchResult.Items.length > 0) {
      const item = response.data.SearchResult.Items[0];
      const title = item.ItemInfo?.Title?.DisplayValue || '不明';
      const imageUrl = item.Images?.Primary?.Large?.URL ||
                       item.Images?.Primary?.Medium?.URL ||
                       '画像URLが見つかりません';

      return {
        success: true,
        title: title,
        imageUrl: imageUrl,
        asin: item.ASIN
      };
    } else {
      return {
        success: false,
        message: '該当する本が見つかりませんでした'
      };
    }
  } catch (error) {
    return {
      success: false,
      message: `エラーが発生しました: ${error.response?.data?.Errors?.[0]?.Message || error.message}`
    };
  }
}

// メイン処理
async function main() {
  const args = process.argv.slice(2);

  if (args.length === 0) {
    console.log('使用方法: node index.js "本のタイトル"');
    console.log('例: node index.js "ハリー・ポッターと賢者の石"');
    process.exit(1);
  }

  const bookTitle = args.join(' ');
  console.log(`検索中: "${bookTitle}"`);
  console.log('---');

  const result = await searchBookCover(bookTitle);

  if (result.success) {
    console.log(`タイトル: ${result.title}`);
    console.log(`ASIN: ${result.asin}`);
    console.log(`表紙画像URL: ${result.imageUrl}`);
  } else {
    console.log(result.message);
  }
}

// プログラム実行
if (require.main === module) {
  main();
}

module.exports = { searchBookCover };
