import math
import numpy as np
import pytest
from hypothesis import given, strategies as st
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool
from apps.api.main import app, Base, session
from apps.api.robotics import forward, inverse, jacobian
engine=create_engine('sqlite://',connect_args={'check_same_thread':False},poolclass=StaticPool)
Base.metadata.create_all(engine)
def override_session():
    with Session(engine) as db: yield db
app.dependency_overrides[session]=override_session
client=TestClient(app)
@given(st.floats(-math.pi,math.pi),st.floats(-math.pi,math.pi))
def test_pose_and_roundtrip(q1,q2):
    out=forward(q1,q2,1.5,1)
    t=np.array(out['matrix']);r=t[:3,:3]
    assert np.allclose(r.T@r,np.eye(3))
    assert np.linalg.det(r)==pytest.approx(1)
    assert np.allclose(t@np.linalg.inv(t),np.eye(4))
    for solution in inverse(*out['position'][:2],1.5,1):
        assert np.allclose(forward(**solution,l1=1.5,l2=1)['position'],out['position'])
def test_jacobian():
    q=np.array([.4,.8]);h=1e-6
    numeric=np.column_stack([(np.array(forward(*(q+np.eye(2)[i]*h),1.5,1)['position'][:2])-np.array(forward(*(q-np.eye(2)[i]*h),1.5,1)['position'][:2]))/(2*h) for i in range(2)])
    assert np.allclose(numeric,jacobian(*q,1.5,1))
def test_unreachable():
    with pytest.raises(ValueError):inverse(4,0,1,1)
def test_api_evidence_and_validation():
    state={'q1':0,'q2':0,'l1':1.5,'l2':1}
    assert client.post('/api/math/fk',json=state).json()['position']==[2.5,0,0]
    response=client.post('/api/experiments',json={'state':state,'prediction_x':2})
    assert response.status_code==201
    assert response.json()['error']==.5
    assert response.json()['mastery_status']=='not_assessed'
    assert len(client.get('/api/experiments').json())>=1
    assert client.post('/api/math/fk',json={**state,'l1':-1}).status_code==422
    assert client.get('/health').json()['ai_connected'] is False
