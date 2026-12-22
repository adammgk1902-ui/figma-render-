import argparse, os
p=argparse.ArgumentParser(); p.add_argument("--out",default="pro/assets"); a=p.parse_args()
os.makedirs(a.out,exist_ok=True)
open(os.path.join(a.out,"LICENSES.md"),"w").write("No external assets. Scene built in code.\n")
print("no assets needed")
