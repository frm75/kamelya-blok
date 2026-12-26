# Kamelya Blok

Tarayıcıda çalışan, çok oyunculu blok oyunu. Harita, İstanbul Ataşehir'deki Atatürk Mahallesi'nin OpenStreetMap verisinden üretilir. Bilgisayarda ve tablette oynanır.

## Yerel ağda çalıştırma

Node.js 20 veya üstü gerekir.

```
npm ci
npm start
```

Açılan pencerede yazan adresi aynı ağdaki cihazların tarayıcısında açın. Windows'ta `baslat.bat` aynı işi yapar. Dünya `kayit/` klasörüne kaydedilir.

## İnternette yayınlama

`INTERNET=1` ile oyuna yalnızca kullanıcı adı ve şifreyle girilir. Bu ayar olmadan oyunu internete açmayın.

Önce sunucuda bir yönetici hesabı açın. Şifreyi üretir ve bir kez gösterir:

```
node tools/hesap.mjs ekle ayse --admin
```

Yönetici giriş yapınca menüde **Oyuncuları yönet** bağlantısını görür (`/yonetim`). Oradan hesap açar, karakter atar, şifre yeniler ve hesap siler. Hesaplar kayıt klasöründeki `hesaplar.json` dosyasında, şifreler özetlenmiş olarak durur. Aracı sunucudaki `KAYIT` değeriyle çalıştırın.

| Değişken | Anlamı |
|---|---|
| `INTERNET` | `1`: girişi zorunlu kılar. Giriş çerezi yalnızca HTTPS'te çalışır. Boşsa giriş sorulmaz (yerel ağ). |
| `HOST` | Dinlenen adres. Vekil arkasında `127.0.0.1` yapın. |
| `PORT` | Varsayılan `3000`. |
| `KAYIT` | Dünya kaydının klasörü. |
| `IP_BASLIK` | Ziyaretçi IP'sini taşıyan başlık. Varsayılan `cf-connecting-ip` (Cloudflare). Başka vekilde, vekilin kendisinin yazdığı bir başlık seçin. |

Örnek systemd birimi: `sunucu/kamelya-blok.service`. Önüne HTTPS sağlayan ve WebSocket geçiren bir vekil ya da Cloudflare Tunnel koyun.

## Geliştirme

```
node --test test/giris.test.mjs   # giriş testleri
npm run harita                    # haritayı yeniden üretir (yaklaşık 6 GB bellek)
```

## Kaynaklar

- Harita verisi © [OpenStreetMap katkıcıları](https://www.openstreetmap.org/copyright), ODbL. `data/osm.json` ve `public/map/` bu veriden türetilmiştir.
- Yükseklik verisi: [Open-Meteo](https://open-meteo.com/), Copernicus DEM.
- [three.js](https://threejs.org/), MIT (`public/vendor/THREE-LICENSE.txt`).
