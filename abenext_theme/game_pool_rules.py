"""Bounded server-authoritative casual 8-ball simulation.

The browser submits only angle and power. The server owns ball positions,
pocket results, group assignment, fouls and the winner.
"""
import math

R = 10
X0, X1, Y0, Y1 = 48, 672, 84, 396
DT, MAX = 1/120, 1600
POCKETS = [(X0,Y0),(360,Y0),(X1,Y0),(X0,Y1),(360,Y1),(X1,Y1)]
RACK = [1,9,2,10,8,3,4,11,5,12,13,6,14,7,15]


def group(n):
    return "cue" if n == 0 else "eight" if n == 8 else "solid" if n < 8 else "stripe"


def ball(b, n):
    return next(p for p in b["balls"] if p["n"] == n)


def remaining(b, seat):
    g = b["groups"][seat-1]
    return sum(not p["out"] and group(p["n"]) == g for p in b["balls"]) if g else 7


def points(b, seat):
    return (7-remaining(b, seat))*100 + (500 if b["winner"] == seat else 0)


def make_ball(n,x,y):
    return {"n":n,"x":x,"y":y,"vx":0,"vy":0,"out":False}


def initial():
    balls = [make_ball(0,178,240)]
    k = 0
    for row in range(5):
        for i in range(row+1):
            balls.append(make_ball(RACK[k],465+row*18.5,240+(i-row/2)*21.2))
            k += 1
    return {"balls":balls,"turn":1,"groups":[None,None],"winner":None,"shots":0,
            "fouls":[0,0],"message":"Break — aim at the rack","last_shot":None,
            "potted":[],"reason":""}


def clamp(v,a,b):
    return max(a,min(b,v))


def place(b,n,x,y):
    p = ball(b,n)
    def free(a,z):
        return all(math.hypot(a-u,z-v)>25 for u,v in POCKETS) and all(
            q is p or q["out"] or math.hypot(a-q["x"],z-q["y"])>21 for q in b["balls"])
    if not free(x,y):
        found = False
        for a in range(X0+30,X1-20,23):
            for z in range(Y0+30,Y1-20,23):
                if free(a,z):
                    x,y,found = a,z,True
                    break
            if found:
                break
    p.update(x=x,y=y,vx=0,vy=0,out=False)


def pocketed(p):
    return any(math.hypot(p["x"]-x,p["y"]-y)<19 for x,y in POCKETS)


def sink(p,s):
    p.update(out=True,vx=0,vy=0)
    s["pots"].append(p["n"])


def physics(b,s):
    s["ticks"] += 1
    for p in b["balls"]:
        if p["out"]:
            continue
        p["x"] += p["vx"]*DT
        p["y"] += p["vy"]*DT
        if pocketed(p):
            sink(p,s)
            continue
        wall = False
        for axis,vel,lo,hi in (("x","vx",X0+R,X1-R),("y","vy",Y0+R,Y1-R)):
            if p[axis]<lo:
                p[axis] = lo
                if p[vel]<0:
                    p[vel] *= -.87
                    wall = True
            if p[axis]>hi:
                p[axis] = hi
                if p[vel]>0:
                    p[vel] *= -.87
                    wall = True
        if wall and s["first"] is not None:
            s["rail"] = True
    balls = b["balls"]
    for i,a in enumerate(balls):
        if a["out"]:
            continue
        for j in range(i+1,len(balls)):
            q = balls[j]
            if q["out"]:
                continue
            dx,dy = q["x"]-a["x"],q["y"]-a["y"]
            d = math.hypot(dx,dy)
            if d>=2*R:
                continue
            if d<1e-8:
                dx,dy,d = 1,0,1
            nx,ny = dx/d,dy/d
            sep = (2*R-d+.001)/2
            a["x"] -= nx*sep
            a["y"] -= ny*sep
            q["x"] += nx*sep
            q["y"] += ny*sep
            rel = (a["vx"]-q["vx"])*nx+(a["vy"]-q["vy"])*ny
            if rel>0:
                impulse = rel*.97
                a["vx"] -= nx*impulse
                a["vy"] -= ny*impulse
                q["vx"] += nx*impulse
                q["vy"] += ny*impulse
                if s["first"] is None and (a["n"] == 0 or q["n"] == 0):
                    s["first"] = q["n"] if a["n"] == 0 else a["n"]
    moving = False
    for p in balls:
        if p["out"]:
            continue
        if pocketed(p):
            sink(p,s)
            continue
        p["x"] = clamp(p["x"],X0+R,X1-R)
        p["y"] = clamp(p["y"],Y0+R,Y1-R)
        speed = math.hypot(p["vx"],p["vy"])
        v = max(0,speed-1.25)
        factor = v/speed if speed>0 else 0
        p["vx"] *= factor
        p["vy"] *= factor
        if v<4:
            p["vx"] = p["vy"] = 0
        else:
            moving = True
    s["quiet"] = 0 if moving else s["quiet"]+1
    return s["quiet"]>=10 or s["ticks"]>=MAX


def settle(b,s):
    seat,first,pots = s["seat"],s["first"],s["pots"]
    other = 3-seat
    own = b["groups"][seat-1]
    scratch,eight,breaking = 0 in pots,8 in pots,b["shots"] == 0
    wrong = first is None or (first == 8 if s["open"] else first != 8 if s["before"] == 0 else group(first) != own)
    foul = scratch or wrong or (not s["rail"] and not any(n != 0 for n in pots))
    for p in b["balls"]:
        p["vx"] = p["vy"] = 0
    b["shots"] += 1
    b["potted"] = list(pots)
    b["last_shot"] = {"type":"shot","angle":s["angle"],"power":s["power"]}
    b["reason"] = ""
    if eight and breaking:
        place(b,8,465,240)
    elif eight:
        b["winner"] = seat if not foul and not s["open"] and s["before"] == 0 else other
        b["reason"] = "Legal eight ball" if b["winner"] == seat else "Early or fouled eight ball"
        b["message"] = b["reason"]
        return
    if not foul and s["open"] and not breaking:
        first_pot = next((n for n in pots if n>0 and n!=8),None)
        if first_pot is not None:
            g = group(first_pot)
            b["groups"][seat-1] = g
            b["groups"][other-1] = "stripe" if g == "solid" else "solid"
    assigned = b["groups"][seat-1]
    keep = not foul and any(n>0 and n!=8 and (not assigned or group(n)==assigned) for n in pots)
    if foul:
        b["fouls"][seat-1] += 1
        place(b,0,178,240)
        b["turn"] = other
        b["message"] = "Scratch — cue ball replaced" if scratch else "Foul — wrong or no first contact" if wrong else "Foul — no cushion or pocket"
    else:
        b["turn"] = seat if keep else other
        b["message"] = "Ball pocketed — shoot again" if keep else "Eight respotted after break" if eight and breaking else "Turn changed"
    if b["shots"]>=180:
        b["winner"],b["reason"],b["message"] = 0,"Casual shot limit","Casual shot limit"


def apply(b,seat,action):
    if b["winner"] is not None or b["turn"] != seat:
        raise ValueError("Not your turn")
    if not isinstance(action,dict) or action.get("type") != "shot":
        raise ValueError("Invalid shot")
    angle,power = action.get("angle"),action.get("power")
    if type(angle) is not int or type(power) is not int or not 0<=angle<3600 or not 10<=power<=100:
        raise ValueError("Invalid shot angle or power")
    cue = ball(b,0)
    if cue["out"]:
        raise ValueError("Cue ball unavailable")
    a = angle*math.pi/1800
    cue["vx"],cue["vy"] = math.cos(a)*power*10.5,math.sin(a)*power*10.5
    s = {"seat":seat,"before":remaining(b,seat),"open":not b["groups"][seat-1],
         "first":None,"pots":[],"rail":False,"ticks":0,"quiet":0,"angle":angle,"power":power}
    while not physics(b,s):
        pass
    settle(b,s)
