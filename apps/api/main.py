"""Local API. UI remains functional independently; cross-device sync is not yet wired."""
import asyncio
import threading
import json
import logging
import os
from datetime import datetime, timezone
from typing import Literal
from fastapi import FastAPI, Depends, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field, ConfigDict
from sqlalchemy import create_engine, Integer, String, Text
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, Session
from .robotics import forward

logging.basicConfig(level=logging.INFO, format='%(message)s')
engine=create_engine(os.getenv('DATABASE_URL','sqlite:///./academy.db'))
class Base(DeclarativeBase): pass
class Evidence(Base):
    __tablename__='evidence'
    id:Mapped[int]=mapped_column(Integer,primary_key=True)
    created_at:Mapped[str]=mapped_column(String)
    payload:Mapped[str]=mapped_column(Text)

def session():
    with Session(engine) as db: yield db

app=FastAPI(title='Robotics Mastery Academy',version='0.1.0')
app.add_middleware(CORSMiddleware,allow_origins=['http://127.0.0.1:3000','http://localhost:3000','http://127.0.0.1:3100','http://localhost:3100'],allow_methods=['GET','POST'],allow_headers=['Content-Type'])
class RobotState(BaseModel):
    model_config=ConfigDict(allow_inf_nan=False,extra='forbid')
    q1:float=Field(ge=-3.141593,le=3.141593)
    q2:float=Field(ge=-3.141593,le=3.141593)
    l1:float=Field(ge=.2,le=3)
    l2:float=Field(ge=.2,le=3)
class Experiment(BaseModel):
    model_config=ConfigDict(allow_inf_nan=False,extra='forbid')
    state:RobotState
    prediction_x:float
class TutorRequest(BaseModel):
    state:RobotState
    question:str=Field(min_length=1,max_length=2000)
class LabAction(BaseModel):
    model_config=ConfigDict(extra='forbid')
    action:Literal['show_frame','set_joint','show_matrix','stop']
    joint:Literal['q1','q2']|None=None
    angle:float|None=Field(default=None,ge=-3.141593,le=3.141593,allow_inf_nan=False)
@app.get('/health')
def health(): return {'status':'ok','mode':'local','ai_connected':False,'ros':'mock'}
@app.post('/api/math/fk')
def fk(state:RobotState): return forward(**state.model_dump())
@app.post('/api/experiments',status_code=201)
def record(experiment:Experiment,db:Session=Depends(session)):
    actual=forward(**experiment.state.model_dump())['position'][0]
    payload={**experiment.model_dump(),'actual_x':actual,'error':abs(experiment.prediction_x-actual),'mastery_status':'not_assessed'}
    row=Evidence(created_at=datetime.now(timezone.utc).isoformat(),payload=json.dumps(payload))
    db.add(row);db.commit();db.refresh(row)
    logging.info(json.dumps({'event':'experiment_recorded','id':row.id}))
    return {'id':row.id,**payload}
@app.get('/api/experiments')
def records(db:Session=Depends(session)):
    return [{'id':r.id,'date':r.created_at,**json.loads(r.payload)} for r in db.query(Evidence).order_by(Evidence.id).all()]
@app.post('/api/tutor')
def tutor(request:TutorRequest):
    pose=forward(**request.state.model_dump())
    return {'mode':'deterministic_mock','specialists':['professor','mathematics'],'text':'The second link world angle is q1 + q2. Predict how one joint changes the tool position, then observe.','numerical_state':pose,'actions':[]}

class CodeRequest(BaseModel):
    model_config=ConfigDict(extra='forbid')
    exercise:Literal['fk','ik','jacobian']
    source:str=Field(min_length=1,max_length=16000)

@app.get('/api/code')
def code_status():
    from .code_runner import runner_status
    return runner_status()

@app.post('/api/code')
async def code_execute(payload:CodeRequest,request:Request):
    from .code_runner import run_exercise
    cancel=threading.Event()
    task=asyncio.create_task(asyncio.to_thread(run_exercise,payload.exercise,payload.source,cancel=cancel))
    try:
        while not task.done():
            await asyncio.wait({task},timeout=0.1)
            if await request.is_disconnected():
                cancel.set()
        return await task
    finally:
        cancel.set()

# Optional specialist orchestration. Imports no ADK or provider SDK at startup.
from .agent_team import AgentRequest

@app.middleware('http')
async def bound_agent_requests(request:Request,call_next):
    if request.url.path == '/api/agents' and request.method == 'POST':
        from starlette.responses import JSONResponse
        if request.headers.get('content-type','').split(';')[0] != 'application/json':
            return JSONResponse({'error':'JSON required'},status_code=415)
        if request.headers.get('origin') != 'http://127.0.0.1:8100':
            return JSONResponse({'error':'Use the academy same-origin proxy'},status_code=403)
        data=bytearray()
        async for chunk in request.stream():
            data.extend(chunk)
            if len(data)>20000:
                return JSONResponse({'error':'Question too large'},status_code=413)
        request._body=bytes(data)
    return await call_next(request)

@app.get('/api/agents')
def agents_status():
    from .agent_team import status
    return status()

@app.post('/api/agents')
async def agents_answer(payload:AgentRequest,request:Request):
    from .agent_team import answer,AgentUnavailableError
    try:
        task=asyncio.create_task(answer(payload))
        try:
            while not task.done():
                await asyncio.wait({task},timeout=0.1)
                if await request.is_disconnected():
                    task.cancel()
                    await task
            return await task
        finally:
            if not task.done():
                task.cancel()
    except AgentUnavailableError as error:
        raise HTTPException(status_code=503,detail=str(error)) from None
    except Exception:
        # Never return provider exception strings, prompt contents or credentials.
        raise HTTPException(status_code=502,detail='Specialist request failed or timed out. Your work is unchanged; use local lesson support or retry.') from None
