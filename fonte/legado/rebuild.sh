set -e
cd /home/claude
H=${1:-6220}
sed "s/HPLACE/$H/" pro2.py > pro2_run.py && python3 -I pro2_run.py && python3 -I pro3.py && python3 -I pro4.py && python3 -I pro5.py && python3 -I pro6.py && python3 -I pro7.py && python3 -I pro8.py && python3 -I pro9.py && python3 -I pro11.py
python3 -I -c "
import re
c='/home/claude/lilla/project/canvas.json'; j=open(c).read(); j=re.sub(r'\"h\":\d+','\"h\":$H',j); open(c,'w').write(j)"
python3 -I build_html.py
