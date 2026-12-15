"""Compare with CV transformations and mixed-integer linear programming."""
import json
from pathlib import Path
import subprocess
import warnings

import cv2
import numpy as np
from scipy.optimize import Bounds, LinearConstraint, milp

ROOT = Path(__file__).resolve().parents[1]

def transform(points, source, dest):
    matrix = cv2.getPerspectiveTransform(np.float32(source), np.float32(dest))
    return cv2.perspectiveTransform(np.float64([points]), matrix)[0]

def largest(beam, w, h, r, m, holes):
    # Unknowns: left, top, height, four binary separation flags per obstacle.
    n = 3 + len(holes)*4
    rows, bounds = [], []
    def limit(a, b, c, u, flags=None):
        z = np.zeros(n)
        z[:3] = a,b,c
        for i,value in (flags or {}).items():
            z[i] = value
        rows.append(z)
        bounds.append(u)
    limit(1,0,r,w-m)
    limit(0,1,1,h-m)
    for corner in [(0,0),(r,0),(0,1),(r,1)]:
        for p,q in zip(beam,np.roll(beam,-1,axis=0)):
            dx,dy = q-p
            limit(dy,-dx,dy*corner[0]-dx*corner[1],
                  dy*p[0]-dx*p[1]-m*np.linalg.norm(q-p))
    big = max(w,h)+m
    for i,(x,y,a,b) in enumerate(holes):
        k = 3+4*i
        limit(1,0,r,x-m+big,{k:big})
        limit(-1,0,0,-x-a-m+big,{k+1:big})
        limit(0,1,1,y-m+big,{k+2:big})
        limit(0,-1,0,-y-b-m+big,{k+3:big})
        limit(0,0,0,-1,{j:-1 for j in range(k,k+4)})
    score = np.zeros(n)
    score[2] = -1
    # HiGHS needs tighter integrality tolerance for placements touching an edge.
    # SciPy forwards this solver option. Retain all other numerical warnings.
    with warnings.catch_warnings():
        warnings.filterwarnings("ignore", message="Unrecognized options detected: .*mip_feasibility_tolerance.*", category=RuntimeWarning)
        result = milp(score, integrality=[0]*3+[1]*(n-3),
                      constraints=LinearConstraint(rows,-np.inf,bounds),
                      bounds=Bounds([m,m,0]+[0]*(n-3),[w,h,h]+[1]*(n-3)),
                      options={"mip_rel_gap":0.0,"mip_feasibility_tolerance":1.e-9})
    if result.status==2:
        return 0
    assert result.success, result.message
    return -result.fun

def random_scene(rng, index):
    w,h = 500,320
    wall = np.int32([[91,64],[1049,95],[1063,701],[130,745]])+rng.integers(-33,34,(4,2))
    beam = np.int32([[180,60],[937,88],[923,635],[174,673]])+rng.integers(-111,112,(4,2))
    holes = [rng.integers([12,12,21,16],[405,229,91,85]).tolist() for _ in range(index%5)]
    return dict(w=w,h=h,wall=wall.tolist(),beam=beam.tolist(),holes=holes,
                m=int(rng.integers(0,23)),ratio=float(rng.uniform(.45,2.6)))

def main():
    rng = np.random.default_rng(123)
    scenes = [random_scene(rng,i) for i in range(250)]
    scenes.append(dict(w=500,h=320,wall=[[0,0],[500,0],[500,320],[0,320]],
                       beam=[[0,0],[500,0],[500,320],[0,320]],
                       m=7,ratio=1.2,holes=[[0,0,500,320]]))
    script = """
const scenes=JSON.parse(require("fs").readFileSync(0,"utf8"))
const dock=require("./web/core")
process.stdout.write(JSON.stringify(scenes.map(s=>dock.setup(s))))
"""
    results = json.loads(subprocess.check_output(["node","-e",script],cwd=ROOT,
                                                 input=json.dumps(scenes).encode()))
    sizes, errors = [], []
    for s,got in zip(scenes,results):
        w,h = s["w"],s["h"]
        wall = [[0,0],[w,0],[w,h],[0,h]]
        light = transform(s["beam"],s["wall"],wall)
        expected = largest(light,w,h,s["ratio"],s["m"],s["holes"])
        best = got["best"]
        sizes.append(abs((best["height"] if best else 0)-expected))
        if best:
            # Traverse actual projector to camera, then camera to wall.
            image = transform(got["target"],[[0,0],[1,0],[1,1],[0,1]],s["beam"])
            measured = transform(image,s["wall"],wall)
            errors.extend(np.linalg.norm(measured-best["corners"],axis=1))
    print("height",len(sizes),max(sizes),"cm")
    print("corner",len(errors),max(errors),"cm")
    assert max(sizes)<.0001 and max(errors)<.0001

if __name__=="__main__":
    main()
