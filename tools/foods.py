"""Everyday foods per 100 g: Arabic|English|kcal|protein|carbs|fat|usual portions (name:grams).
Everyday foods: common USDA reference values. Saudi dishes (D): Frontiers in Nutrition 2025, 10.3389/fnut.2025.1658078, CC BY 4.0."""
import json
T='''رز أبيض مطبوخ|White rice, cooked|130|2.7|28.2|0.3|كوب/cup:158,ملعقة/tbsp:12
رز بسمتي مطبوخ|Basmati rice, cooked|121|3.5|25.2|0.4|كوب/cup:158
رز بني مطبوخ|Brown rice, cooked|112|2.3|23.5|0.8|كوب/cup:195
رز أبيض ني|White rice, raw|365|7.1|80|0.7|كوب/cup:185
مكرونة مطبوخة|Pasta, cooked|158|5.8|30.9|0.9|كوب/cup:140
مكرونة نية|Pasta, dry|371|13|74.7|1.5|
برغل مطبوخ|Bulgur, cooked|83|3.1|18.6|0.2|كوب/cup:182
كينوا مطبوخة|Quinoa, cooked|120|4.4|21.3|1.9|كوب/cup:185
كسكسي مطبوخ|Couscous, cooked|112|3.8|23.2|0.2|كوب/cup:157
شوفان|Rolled oats|379|13.2|67.7|6.5|نصف كوب/half cup:40,ملعقة/tbsp:10
كورن فليكس|Corn flakes|357|7.5|84|0.4|كوب/cup:28
قرانولا|Granola|471|10|64|20|نصف كوب/half cup:60
خبز عربي|Pita bread|275|9.1|55.7|1.2|رغيف كبير/large:90,رغيف صغير/small:40
خبز بر|Whole wheat bread|247|13|41|3.4|شريحة/slice:32
توست أبيض|White toast|266|8.9|49|3.3|شريحة/slice:28
صامولي|Bread roll|276|9|52|3|حبة/piece:70
تميس|Tamees bread|285|9|54|3.5|رغيف/piece:300,ربع/quarter:75
خبز تورتيلا|Wheat tortilla|306|8.2|50.4|7.9|حبة/piece:49
كرواسون|Croissant|406|8.2|45.8|21|حبة/piece:57
صدر دجاج مطبوخ|Chicken breast, cooked|165|31|0|3.6|صدر/breast:172
صدر دجاج ني|Chicken breast, raw|120|22.5|0|2.6|صدر/breast:200
فخذ دجاج مطبوخ|Chicken thigh, cooked|209|26|0|10.9|فخذ/thigh:116
دجاج مشوي بالجلد|Roast chicken with skin|239|27.3|0|13.6|ربع/quarter:180,نصف/half:360
لحم مفروم 10% مطبوخ|Lean ground beef, cooked|217|26.1|0|11.8|
لحم مفروم 20% مطبوخ|Ground beef 20%, cooked|270|25.8|0|17.8|
ستيك بقر مشوي|Beef steak, grilled|217|29|0|10.4|
لحم غنم مطبوخ|Lamb, cooked|258|25.6|0|16.5|
لحم حاشي مطبوخ|Camel meat, cooked|160|29|0|4.5|
كبدة بقر مطبوخة|Beef liver, cooked|175|26.5|5.1|4.7|
كبدة دجاج مطبوخة|Chicken liver, cooked|167|24.5|0.9|6.5|
صدر ديك رومي|Turkey breast, cooked|147|30.1|0|2.1|شريحة/slice:28
كفتة مشوية|Grilled kofta|245|18|4|17.5|سيخ/skewer:80
شيش طاووق|Shish tawook|160|24|3|5.5|سيخ/skewer:100
تونة بالماء|Tuna in water|116|25.5|0|0.8|علبة/can:120
تونة بالزيت مصفاة|Tuna in oil, drained|198|29.1|0|8.2|علبة/can:120
سلمون مطبوخ|Salmon, cooked|206|22.1|0|12.4|قطعة/fillet:150
هامور مشوي|Grouper, cooked|118|24.8|0|1.3|قطعة/fillet:150
بلطي مطبوخ|Tilapia, cooked|128|26.2|0|2.7|قطعة/fillet:115
ربيان مطبوخ|Shrimp, cooked|99|24|0.2|0.3|
سردين معلب|Canned sardines|208|24.6|0|11.5|علبة/can:92
بيض|Egg|143|12.6|0.7|9.5|حبة/egg:50
بيض مسلوق|Boiled egg|155|12.6|1.1|10.6|حبة/egg:50
بيض مقلي|Fried egg|196|13.6|0.8|14.8|حبة/egg:46
بياض بيض|Egg white|52|10.9|0.7|0.2|حبة/white:33
حليب كامل الدسم|Whole milk|61|3.2|4.8|3.3|كوب/cup:244
حليب قليل الدسم|Low-fat milk|50|3.3|4.8|2|كوب/cup:244
حليب خالي الدسم|Skim milk|34|3.4|5|0.1|كوب/cup:245
لبن|Laban|60|3.2|4.7|3.2|كوب/cup:245,علبة/bottle:180
زبادي كامل الدسم|Whole yogurt|61|3.5|4.7|3.3|علبة/pot:170
زبادي يوناني كامل|Greek yogurt|97|9|4|5|علبة/pot:170
زبادي يوناني خالي الدسم|Greek yogurt, fat-free|59|10.2|3.6|0.4|علبة/pot:170
لبنة|Labneh|173|8|6|13|ملعقة/tbsp:20
جبن فيتا|Feta|265|14.2|3.9|21.5|قطعة/piece:30
حلوم|Halloumi|321|21.3|2.2|25.5|شريحة/slice:30
موزاريلا|Mozzarella|280|22.2|2.2|20|
شيدر|Cheddar|403|22.9|3.1|33.3|شريحة/slice:20
جبن كريمي|Cream cheese|342|6|5|33|ملعقة/tbsp:15
جبن مثلثات|Cheese triangles|240|9|6|20|حبة/piece:17
جبن قريش|Cottage cheese|98|11.1|3.4|4.3|كوب/cup:210
قشطة|Table cream|230|2.5|4|23|ملعقة/tbsp:20
تمر|Dates|282|2.5|75|0.4|حبة/date:8
تمر مجدول|Medjool dates|277|1.8|75|0.2|حبة/date:24
موز|Banana|89|1.1|22.8|0.3|حبة/piece:118
تفاح|Apple|52|0.3|13.8|0.2|حبة/piece:182
برتقال|Orange|47|0.9|11.8|0.1|حبة/piece:131
مانجو|Mango|60|0.8|15|0.4|كوب/cup:165
عنب|Grapes|69|0.7|18.1|0.2|كوب/cup:151
بطيخ|Watermelon|30|0.6|7.6|0.2|كوب/cup:152
شمام|Melon|34|0.8|8.2|0.2|كوب/cup:160
فراولة|Strawberries|32|0.7|7.7|0.3|كوب/cup:150
أناناس|Pineapple|50|0.5|13.1|0.1|كوب/cup:165
كيوي|Kiwi|61|1.1|14.7|0.5|حبة/piece:69
رمان|Pomegranate|83|1.7|18.7|1.2|نصف كوب/half cup:87
توت أزرق|Blueberries|57|0.7|14.5|0.3|كوب/cup:148
أفوكادو|Avocado|160|2|8.5|14.7|حبة/piece:150
خوخ|Peach|39|0.9|9.5|0.3|حبة/piece:150
كمثرى|Pear|57|0.4|15.2|0.1|حبة/piece:178
بطاطس مسلوقة|Boiled potato|87|1.9|20.1|0.1|حبة/piece:150
بطاطس مقلية|French fries|312|3.4|41.4|14.7|وسط/medium:117
بطاطا حلوة مشوية|Baked sweet potato|90|2|20.7|0.2|حبة/piece:150
طماطم|Tomato|18|0.9|3.9|0.2|حبة/piece:123
خيار|Cucumber|15|0.7|3.6|0.1|حبة/piece:120
خس|Lettuce|17|1.2|3.3|0.3|كوب/cup:47
بروكلي|Broccoli|34|2.8|6.6|0.4|كوب/cup:91
جزر|Carrot|41|0.9|9.6|0.2|حبة/piece:61
بصل|Onion|40|1.1|9.3|0.1|حبة/piece:110
سبانخ|Spinach|23|2.9|3.6|0.4|كوب/cup:30
كوسا|Zucchini|17|1.2|3.1|0.3|حبة/piece:196
فلفل بارد|Bell pepper|31|1|6|0.3|حبة/piece:119
باذنجان|Eggplant|25|1|5.9|0.2|
ذرة حلوة|Sweet corn|96|3.4|21|1.5|كوب/cup:164
بازلاء|Green peas|84|5.4|15.6|0.2|كوب/cup:160
فطر|Mushrooms|22|3.1|3.3|0.3|كوب/cup:70
عدس مطبوخ|Lentils, cooked|116|9|20.1|0.4|كوب/cup:198
حمص حب مطبوخ|Chickpeas, cooked|164|8.9|27.4|2.6|كوب/cup:164
فول مدمس|Ful medames|110|7.6|19.7|0.4|كوب/cup:170
فاصوليا حمراء|Kidney beans, cooked|127|8.7|22.8|0.5|كوب/cup:177
حمص بطحينة|Hummus|166|7.9|14.3|9.6|ملعقة/tbsp:15
متبل|Moutabal|130|3|8|10|ملعقة/tbsp:15
فلافل|Falafel|333|13.3|31.8|17.8|حبة/piece:17
تبولة|Tabbouleh|120|2.5|11|8|كوب/cup:160
شوربة عدس|Lentil soup|65|3.8|9.5|1.4|كوب/cup:240
سلطة خضراء|Green salad|20|1.2|4|0.2|صحن/bowl:150
سلطة سيزر|Caesar salad|150|6|6|11.5|صحن/bowl:200
زيت زيتون|Olive oil|884|0|0|100|ملعقة كبيرة/tbsp:14,ملعقة صغيرة/tsp:5
زيت نباتي|Vegetable oil|884|0|0|100|ملعقة كبيرة/tbsp:14,ملعقة صغيرة/tsp:5
زبدة|Butter|717|0.9|0.1|81|ملعقة/tbsp:14
سمن|Ghee|890|0.3|0|99.5|ملعقة/tbsp:13
طحينة|Tahini|595|17|21.2|53.8|ملعقة/tbsp:15
زبدة فول سوداني|Peanut butter|588|25|20|50|ملعقة/tbsp:16
عسل|Honey|304|0.3|82.4|0|ملعقة/tbsp:21
سكر|Sugar|387|0|100|0|ملعقة صغيرة/tsp:4
مربى|Jam|278|0.4|69|0.1|ملعقة/tbsp:20
مايونيز|Mayonnaise|680|1|0.6|75|ملعقة/tbsp:14
كاتشب|Ketchup|101|1|27|0.1|ملعقة/tbsp:17
ثومية|Garlic sauce|430|1.5|8|44|ملعقة/tbsp:15
لوز|Almonds|579|21.2|21.6|49.9|حفنة/handful:28
كاجو|Cashews|553|18.2|30.2|43.9|حفنة/handful:28
جوز|Walnuts|654|15.2|13.7|65.2|حفنة/handful:28
فستق|Pistachios|560|20.2|27.2|45.3|حفنة/handful:28
فول سوداني|Peanuts|567|25.8|16.1|49.2|حفنة/handful:28
واي بروتين|Whey protein powder|390|78|8|5|سكوب/scoop:30
بار بروتين|Protein bar|360|33|35|10|حبة/bar:60
قهوة سوداء|Black coffee|1|0.1|0|0|كوب/cup:240
قهوة عربية|Arabic coffee|2|0.1|0.3|0|فنجان/cup:60
لاتيه|Latte|56|3.1|5|2.8|وسط/medium:350
كابتشينو|Cappuccino|45|2.7|4|2.2|وسط/medium:350
شاي بدون سكر|Tea, no sugar|1|0|0.3|0|كوب/cup:240
كولا|Cola|42|0|10.6|0|علبة/can:330
كولا دايت|Diet cola|0|0|0|0|علبة/can:330
مشروب طاقة|Energy drink|45|0.3|11|0|علبة/can:250
عصير برتقال|Orange juice|45|0.7|10.4|0.2|كوب/cup:248
شاورما دجاج|Chicken shawarma|215|15|17|9.5|صغير/small:150,كبير/large:250
شاورما لحم|Beef shawarma|240|14|17|13|صغير/small:150,كبير/large:250
برجر لحم|Beef burger|254|13|24|11.5|حبة/piece:200
برجر دجاج مقلي|Fried chicken burger|255|12.5|25|11.5|حبة/piece:200
بيتزا جبن|Cheese pizza|266|11.4|33.3|9.8|شريحة/slice:107
بروستد دجاج|Fried chicken|290|22|10|18|قطعة/piece:120
ناجتس|Chicken nuggets|296|15|16|19.5|حبة/piece:17
سمبوسة لحم|Meat samosa|290|10|28|15|حبة/piece:35
سمبوسة جبن|Cheese samosa|310|9|30|17|حبة/piece:35
ورق عنب|Stuffed vine leaves|150|2.5|20|6.8|حبة/piece:20
شوكولاتة داكنة|Dark chocolate|598|7.8|45.9|42.6|مربع/square:10
شوكولاتة حليب|Milk chocolate|535|7.7|59.4|29.7|مربع/square:10
آيسكريم فانيلا|Vanilla ice cream|207|3.5|23.6|11|كرة/scoop:66
شيبس|Potato chips|536|7|53|34.6|كيس صغير/small bag:25
بسكويت|Biscuits|480|6.5|66|21|حبة/piece:10
دونات|Donut|421|5.7|50|22|حبة/piece:60
كنافة|Kunafa|330|7|42|15|قطعة/piece:120
بقلاوة|Baklava|430|6.5|50|23|حبة/piece:40
بسبوسة|Basbousa|340|4.5|52|13|قطعة/piece:80
معمول تمر|Date maamoul|420|6|64|16|حبة/piece:30
فشار|Popcorn|387|12.9|77.9|4.5|كوب/cup:8
كيك الأرز|Rice cakes|387|8.2|81.5|2.8|حبة/piece:9'''
D='''كبسة لحم|Meat kabsa|137.41|7.28|15.56|4.97
كبسة دجاج|Chicken kabsa|108.43|5.06|14.64|3.26
مندي|Mandi|104.27|5.42|11.15|3.9
حنيذ|Haneeth|125.47|12.96|12.45|1.96
سليق|Saleeq|111.81|6.51|11.08|4.32
جريش|Jareesh|119.65|5.06|15.72|3.92
مرقوق|Margoug|89.21|4.08|10.98|3.6
ثريد|Tharid|99.47|5.83|9.24|4.53
منسف|Mansaf|239.86|12.27|16.25|13.25
صيادية|Sayadiyah|172.52|9.38|26.61|2.76
رز حساوي|Hasawi rice|134.96|7.08|16.97|4.45
منتو|Mantu|160.7|6.29|21.36|5.35
مطبق|Mutabbaq|156.59|7.01|15.95|6.94
كبيبة حائل|Hail kbebah|127.08|5.01|18.01|4.07
شيش برك|Shish barak|126.28|4.63|13.83|5.43
تمن|Temmn|117.71|5.71|14.67|4.03
رقش|Raqsh|115.59|7.17|5.9|7.19
معصوب|Masoob|180.47|3.79|35.15|4.05
عريكة|Areekah|306.86|5.63|50.16|10.28
عصيدة جنوبية|Southern aseedah|251.58|4.24|48.22|6.09
حنيني|Hininy|196.22|3.43|37.52|5.06
مراصيع|Marasee|230.91|7.26|41.09|4.49'''
out=[];bad=[]
for src,t in(('d',D),('u',T)):
    for l in t.split('\n'):
        a,e,k,p,c,f,*u=l.split('|');k,p,c,f=map(float,(k,p,c,f))
        est=4*p+4*c+9*f
        if abs(est-k)>max(12,.16*k):bad.append((e,k,round(est)))
        us=[[*x.split(':')[0].split('/'),float(x.split(':')[1])] for x in (u[0].split(',') if u and u[0] else [])]
        if src=='d':us=[['صحن','plate',350.0],['صحن صغير','small plate',200.0]]
        out.append([a,e,round(k),p,c,f,us])
print(len(out),'check',bad);assert len({o[0] for o in out})==len(out)
json.dump(out,open('src/data/foods.json','w'),ensure_ascii=False,separators=(',',':'))
