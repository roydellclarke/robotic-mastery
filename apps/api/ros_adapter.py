"""Explicit mock boundary. No physical hardware or ROS dependency."""
from dataclasses import dataclass, field
@dataclass
class MockROSAdapter:
    mode: str = field(default='mock', init=False)
    joint_positions: tuple[float,float] = (0.0,0.0)
    def feedback(self) -> dict:
        return {'mode':self.mode,'joint_positions':self.joint_positions,'units':'radians'}
