# Kombin

Dolabındaki kıyafetlerin fotoğraflarından, bu sezonun moda trendlerine uygun kombin öneren ücretsiz web uygulaması.

- Her şey kullanıcının telefonunda çalışır: fotoğraflar ve dolap cihazda (IndexedDB) saklanır, hiçbir sunucuya gönderilmez.
- Renk, fotoğraftan piksel analiziyle bulunur; kıyafet türü tarayıcıda çalışan MobileNet modeliyle tahmin edilir.
- Kombinler `trends.json` içindeki sezon kurallarına göre puanlanır. Bu dosya her sezon başında güncellenir; uygulama internete bağlandığında yenisini alır.
