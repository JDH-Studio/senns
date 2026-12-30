# Usage: python release.py <course folder>. Builds release.sql from lessons.json and exam-questions.json.
import json,sys,os
d=sys.argv[1]; S=json.load(open(d+"/lessons.json",encoding="utf-8")); P=json.load(open(d+"/exam-questions.json",encoding="utf-8"))
src=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),"release_template.sql"),encoding="utf-8").read()
L=json.dumps(S,ensure_ascii=False); Q=json.dumps(P,ensure_ascii=False); assert "$senns$" not in L+Q
m=[x["module_position"] for x in S]
g=f"select 1 from public.lessons l join public.modules m on m.id=l.module_id where m.course_id=v_course and m.position between {min(m)} and {max(m)}"
open(d+"/release.sql","w",encoding="utf-8",newline="\n").write(src.replace("@GUARD@",g).replace("@CODE@",P["courseCode"]).replace("@PID@",P["id"]).replace("@N@",str(len(S))).replace("@LESSONS@",L).replace("@PAPER@",Q))
