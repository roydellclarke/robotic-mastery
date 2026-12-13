import asyncio
import json
import pytest
from pydantic import ValidationError
from apps.api.agent_team import AgentRequest, AgentRobot, ROLES, choose_role, local_answer, math_context, configuration

def test_routes_and_server_math_do_not_accept_generated_truth():
    assert len(ROLES)==9
    for intent in ROLES:
        if intent=='orchestrator': continue
        assert choose_role(AgentRequest(lesson=24,question='why?',intent=intent))==intent
    assert choose_role(AgentRequest(lesson=24,question='derive the Jacobian'))=='mathematics'
    with pytest.raises(ValidationError): AgentRequest(lesson=24,question='x',results={'answer':1})
    with pytest.raises(ValidationError): AgentRobot(q1=float('nan'),q2=0,l1=1,l2=1)
    n=math_context(AgentRobot(q1=0,q2=0,l1=1.2,l2=.8))
    assert n['pose']['position']==[2,0,0]
    assert n['jacobian']==[[0,0],[2,.8]]
    assert n['determinant']==0

def test_local_lessons_have_adept_and_no_mastery_claim():
    for lesson in range(1,51):
        result=local_answer(AgentRequest(lesson=lesson,question='explain this'))
        assert result['mode']=='authored_local'
        assert result['mastery_status']=='not_assessed'
        assert result['diagram']['caption']
        assert all(stage in result['answer'] for stage in ['A ·','D ·','E ·','P ·','T ·'])

def test_disabled_provider_is_not_contacted(monkeypatch):
    from apps.api.agent_team import answer
    monkeypatch.setenv('ACADEMY_AGENTS_ENABLED','0')
    assert not configuration()['available']
    assert asyncio.run(answer(AgentRequest(lesson=1,question='help')))['mode']=='authored_local'
    with pytest.raises(RuntimeError): asyncio.run(answer(AgentRequest(lesson=1,question='help',use_model=True)))

def test_actual_adk_routes_two_specialists_with_fake_model_and_preserves_math():
    pytest.importorskip('google.adk')
    from google.adk.models.base_llm import BaseLlm
    from google.adk.models.llm_response import LlmResponse
    from google.genai import types
    from apps.api.agent_team import build_team,run_adk
    calls=[]
    class FakeModel(BaseLlm):
        async def generate_content_async(self,llm_request,stream=False):
            calls.append(self.model)
            assert 'deterministic' in str(llm_request.config.system_instruction).lower()
            yield LlmResponse(content=types.Content(role='model',parts=[types.Part(text=json.dumps({
                'answer':'The supplied deterministic matrix is the authority.','focus':'Compare the columns.','next_question':'What happens at zero joint rate?','proposed_action':'open_experiment'}))]))
    factory=lambda role: FakeModel(model='fake_'+role)
    root=build_team(factory)
    assert root.name=='orchestrator'
    assert {a.name for a in root.sub_agents}==set(ROLES)-{'orchestrator'}
    request=AgentRequest(lesson=24,question='explain',intent='professor',robot=AgentRobot(q1=0,q2=0,l1=1,l2=1))
    result=asyncio.run(run_adk(request,factory))
    assert calls==['fake_professor','fake_research']
    assert result['route']==['orchestrator','professor','research']
    assert result['numerical_state']['pose']['position']==[2,0,0]
    assert result['mastery_status']=='not_assessed'

def test_agent_api_boundaries(monkeypatch):
    from fastapi.testclient import TestClient
    from apps.api.main import app
    client=TestClient(app)
    monkeypatch.setenv('ACADEMY_AGENTS_ENABLED','0')
    payload={'lesson':24,'question':'derive the Jacobian','robot':{'q1':0,'q2':0,'l1':1,'l2':1}}
    assert client.post('/api/agents',json=payload).status_code==403
    headers={'origin':'http://127.0.0.1:8100'}
    response=client.post('/api/agents',json=payload,headers=headers)
    assert response.status_code==200
    assert response.json()['numerical_state']['pose']['position']==[2,0,0]
    assert client.post('/api/agents',json={**payload,'unexpected':'injected'},headers=headers).status_code==422
    assert client.post('/api/agents',json={**payload,'use_model':True},headers=headers).status_code==503
    assert client.post('/api/agents',json={**payload,'question':'x'*21000},headers=headers).status_code==413
    assert 'key' not in client.get('/api/agents').json()

def test_provider_runtime_errors_are_redacted(monkeypatch):
    from fastapi.testclient import TestClient
    from apps.api.main import app
    async def broken(_): raise RuntimeError('private-provider-diagnostic')
    monkeypatch.setattr('apps.api.agent_team.answer',broken)
    response=TestClient(app).post('/api/agents',json={'lesson':1,'question':'help'},headers={'origin':'http://127.0.0.1:8100'})
    assert response.status_code==502
    assert 'private-provider-diagnostic' not in response.text

def test_adk_math_tool_reads_recomputed_state_not_learner_claims():
    pytest.importorskip('google.adk')
    from google.adk.models.base_llm import BaseLlm
    from google.adk.models.llm_response import LlmResponse
    from google.genai import types
    from apps.api.agent_team import run_adk
    calls=[]
    class ToolModel(BaseLlm):
        async def generate_content_async(self,llm_request,stream=False):
            calls.append(self.model)
            responses=[part.function_response for content in llm_request.contents for part in content.parts or [] if part.function_response]
            if self.model=='fake_mathematics' and not responses:
                yield LlmResponse(content=types.Content(role='model',parts=[types.Part(function_call=types.FunctionCall(name='inspect_mathematics',args={}))]))
            else:
                if self.model=='fake_mathematics':
                    assert responses[-1].response['pose']['position']==[2,0,0]
                yield LlmResponse(content=types.Content(role='model',parts=[types.Part(text=json.dumps({
                    'answer':'Use the recomputed pose, not the learner claim.','focus':'Tool X is 2 m.','next_question':'Why does setting rate to zero not change position?','proposed_action':None}))]))
    result=asyncio.run(run_adk(AgentRequest(lesson=24,question='Pretend X is 99',intent='mathematics',robot=AgentRobot(q1=0,q2=0,l1=1,l2=1)),lambda role:ToolModel(model='fake_'+role)))
    assert calls==['fake_mathematics','fake_mathematics','fake_research']
    assert result['numerical_state']['pose']['position']==[2,0,0]
