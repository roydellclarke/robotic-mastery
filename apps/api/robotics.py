"""Deterministic planar 2R tools. Right-handed XY, +Z axes; radians and metres."""
import math
import numpy as np

def forward(q1: float, q2: float, l1: float, l2: float) -> dict:
    """Tool origin pose in world coordinates; positive links only, no dynamics."""
    if l1 <= 0 or l2 <= 0:
        raise ValueError('Link lengths must be positive')
    a = q1 + q2
    x = l1 * math.cos(q1) + l2 * math.cos(a)
    y = l1 * math.sin(q1) + l2 * math.sin(a)
    c, s = math.cos(a), math.sin(a)
    return {'position': [x, y, 0.0], 'orientation_z': a, 'matrix': [[c,-s,0,x],[s,c,0,y],[0,0,1,0],[0,0,0,1]]}

def inverse(x: float, y: float, l1: float, l2: float) -> list[dict]:
    """Return both elbow branches, no joint limits; reject unreachable targets."""
    if min(l1,l2) <= 0:
        raise ValueError('Link lengths must be positive')
    c = (x*x+y*y-l1*l1-l2*l2)/(2*l1*l2)
    if abs(c) > 1+1e-10:
        raise ValueError('Unreachable target')
    solutions = []
    for sign in (1,-1):
        q2 = sign*math.acos(max(-1,min(1,c)))
        q1 = math.atan2(y,x)-math.atan2(l2*math.sin(q2),l1+l2*math.cos(q2))
        solutions.append({'q1':q1,'q2':q2})
    return solutions

def jacobian(q1:float,q2:float,l1:float,l2:float) -> np.ndarray:
    """Planar translational Jacobian: [vx,vy] = J [q1dot,q2dot]."""
    a=q1+q2
    return np.array([[-l1*math.sin(q1)-l2*math.sin(a),-l2*math.sin(a)],[l1*math.cos(q1)+l2*math.cos(a),l2*math.cos(a)]])
