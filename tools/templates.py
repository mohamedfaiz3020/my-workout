"""Ready plans. day|name, then exercise id|sets|reps|rest."""
import json
mine=json.load(open('src/data/myplan.json'));ids={x['id'] for x in json.load(open('src/data/catalog.json'))}
plain={d:dict(name=v['name'],items=[{k:x for k,x in i.items() if k not in('targets','weight')}|dict(weight=None) for i in v['items']]) for d,v in mine['plan'].items()}
R={
'full3':('جسم كامل · 3 أيام','Full body · 3 days','مناسب للبداية','Good for starting',{
0:('جسم كامل A · Full body A','barbell-squat|3|8|120;barbell-bench-press|3|8|120;lat-pulldown|3|10|90;dumbbell-seated-overhead-press|2|10|90;front-plank-on-elbows|3|30s|60'),
2:('جسم كامل B · Full body B','barbell-romanian-deadlift|3|8|120;dumbbell-incline-bench-press|3|10|90;machine-seated-cable-row|3|10|90;machine-leg-press|3|12|90;dumbbell-lateral-raise|2|15|60'),
4:('جسم كامل C · Full body C','dumbbell-goblet-squat|3|10|90;machine-chest-press|3|10|90;dumbbell-single-arm-row|3|10|90;barbell-hip-thrust|3|10|90;barbell-curl|2|12|60;cable-rope-pushdown|2|12|60')}),
'ul4':('علوي / سفلي · 4 أيام','Upper / lower · 4 days','كل عضلة مرتين بالأسبوع','Each muscle twice a week',{
0:('علوي A · Upper A','barbell-bench-press|4|6-8|120;barbell-bent-over-row|4|6-8|120;dumbbell-seated-overhead-press|3|8-10|90;lat-pulldown|3|10|90;barbell-curl|3|10|60;cable-rope-pushdown|3|10|60'),
1:('سفلي A · Lower A','barbell-squat|4|6-8|150;barbell-romanian-deadlift|3|8-10|120;machine-leg-press|3|12|90;seated-leg-curl|3|12|75;standing-calf-raise-machine|4|12|60'),
3:('علوي B · Upper B','dumbbell-incline-bench-press|4|8-10|90;machine-seated-cable-row|4|10|90;machine-pec-fly|3|12|60;cable-rope-face-pulls|3|15|60;dumbbell-lateral-raise|3|15|60;dumbbell-hammer-curl|3|12|60'),
4:('سفلي B · Lower B','barbell-deadlift|3|5|180;dumbbell-bulgarian-split-squat|3|10|90;machine-leg-extension|3|12|75;lying-leg-curl|3|12|75;machine-seated-calf-raise|4|15|60')}),
'ppl3':('دفع سحب أرجل · 3 أيام','Push pull legs · 3 days','تقسيمة بسيطة','A simple split',{
0:('دفع · Push','barbell-bench-press|4|8|120;dumbbell-seated-overhead-press|3|10|90;machine-pec-fly|3|12|60;dumbbell-lateral-raise|3|15|60;cable-rope-pushdown|3|12|60'),
2:('سحب · Pull','lat-pulldown|4|10|90;barbell-bent-over-row|3|8|120;machine-seated-cable-row|3|10|90;cable-rope-face-pulls|3|15|60;barbell-curl|3|10|60'),
4:('أرجل · Legs','barbell-squat|4|8|150;barbell-romanian-deadlift|3|10|120;machine-leg-press|3|12|90;seated-leg-curl|3|12|75;standing-calf-raise-machine|4|15|60')}),
'home3':('في البيت بدون أجهزة · 3 أيام','At home, no machines · 3 days','وزن الجسم فقط','Body weight only',{
0:('البيت A · Home A','bodyweight-squat|3|15|60;push-up|3|10|60;glute-bridge|3|15|60;front-plank-on-elbows|3|30s|45;mountain-climber|3|20|45'),
2:('البيت B · Home B','bodyweight-reverse-lunge|3|10|60;incline-push-up|3|12|60;supermans|3|15|45;dead-bug|3|10|45;jumping-jack|3|30|45'),
4:('البيت C · Home C','bodyweight-step-up|3|12|60;bodyweight-knee-push-ups|3|12|60;single-leg-glute-bridge|3|10|60;bicycle-crunches|3|20|45;burpee|3|8|60')}),
'women4':('أرجل وأرداف وعلوي · 4 أيام','Glutes, legs and upper · 4 days','تركيز على الأرداف والأرجل','Focus on glutes and legs',{
0:('أرداف · Glutes','barbell-hip-thrust|4|10|120;dumbbell-bulgarian-split-squat|3|10|90;cable-kickback|3|12|60;machine-hip-abduction|3|15|60'),
1:('علوي · Upper','lat-pulldown|3|10|90;dumbbell-seated-overhead-press|3|10|90;machine-seated-cable-row|3|12|90;dumbbell-lateral-raise|3|15|60;cable-rope-pushdown|3|12|60'),
3:('أرجل · Legs','dumbbell-goblet-squat|4|10|90;barbell-romanian-deadlift|3|10|90;machine-leg-press|3|12|90;lying-leg-curl|3|12|75;standing-calf-raise-machine|3|15|60'),
4:('جسم كامل خفيف · Light full body','dumbbell-walking-lunges|3|12|75;incline-push-up|3|10|60;glute-bridge|3|15|60;front-plank-on-elbows|3|30s|45')}),
}
out=[dict(id='ppl6',ar='دفع سحب أرجل · 6 أيام',en='Push pull legs · 6 days',sa='كل عضلة مرتين، والسبت راحة',se='Each muscle twice, Saturday off',plan=plain)]
for k,(a,e,sa,se,days) in R.items():
    p={}
    for d,(n,x) in days.items():
        it=[]
        for q in x.split(';'):
            i,s,r,rest=q.split('|');assert i in ids,i
            it.append(dict(ex=i,sets=int(s),reps=r.replace('30s','30 ث'),weight=None,rest=int(rest)))
        p[d]=dict(name=n,items=it)
    out.append(dict(id=k,ar=a,en=e,sa=sa,se=se,plan=p))
json.dump(out,open('src/data/templates.json','w'),ensure_ascii=False);print([ (o['id'],len(o['plan'])) for o in out])
