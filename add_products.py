import json

with open("data/products.json", "r", encoding="utf-8") as file:
    items = json.load(file)

for item in items:
    item["image_src"] = f"https://images.acooltoys.com/images/2020/09/{item['sku']}.jpg"
    item["description"] = ""

with open("data/products.json", "w", encoding="utf-8") as file:
    json.dump(items, file, indent=4, ensure_ascii=False)