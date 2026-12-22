-- Sync broken or missing Product ImageURL entries with verified URLs and local /images/* paths
-- Matches docker/init-db.sql and coffee-web/public/images/*

UPDATE Products
SET ImageURL = N'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?q=80&w=600'
WHERE ProductName = N'Espresso Sữa Đá'
  AND (ImageURL IS NULL OR ImageURL LIKE '%kingcoffee.com.vn%' OR LTRIM(RTRIM(ImageURL)) = '');

UPDATE Products
SET ImageURL = N'https://images.unsplash.com/photo-1517701604599-bb29b565090c?q=80&w=600'
WHERE ProductName = N'Cold Brew Cam Sả'
  AND (ImageURL IS NULL OR ImageURL LIKE '%kingcoffee.com.vn%' OR LTRIM(RTRIM(ImageURL)) = '');

UPDATE Products
SET ImageURL = N'https://images.unsplash.com/photo-1510591509098-f4fdc6d0ff04?q=80&w=600'
WHERE ProductName = N'Cà phê đen'
  AND (ImageURL IS NULL OR ImageURL LIKE '%oola.vn%' OR LTRIM(RTRIM(ImageURL)) = '');

-- Legacy product names fallback (if present in DB) using local coffee-web/public/images/*
UPDATE Products
SET ImageURL = N'/images/latte-art.jpg'
WHERE ProductName LIKE N'%Latte Nghệ Thuật%'
  AND (ImageURL IS NULL OR LTRIM(RTRIM(ImageURL)) = '' OR ImageURL LIKE 'src/assets/%');

UPDATE Products
SET ImageURL = N'/images/espresso.jpg'
WHERE ProductName LIKE N'%Espresso Alchemist%'
  AND (ImageURL IS NULL OR LTRIM(RTRIM(ImageURL)) = '' OR ImageURL LIKE 'src/assets/%');

UPDATE Products
SET ImageURL = N'/images/peach-tea.jpg'
WHERE ProductName LIKE N'%Trà Đào Đá Xay%'
  AND (ImageURL IS NULL OR LTRIM(RTRIM(ImageURL)) = '' OR ImageURL LIKE 'src/assets/%');

-- Verify updated rows
SELECT ProductId, ProductName, ImageURL
FROM Products
WHERE ProductId IN (9, 11, 17)
ORDER BY ProductId;
