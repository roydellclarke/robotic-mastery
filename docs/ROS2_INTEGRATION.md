# ROS 2 integration
Core web/API have no ROS imports. Optional adapters will consume validated joint targets and publish simulated feedback. Target environment: Ubuntu 24.04, ROS 2 Jazzy, Gazebo Harmonic, RViz, MoveIt 2, ros2_control. Jazzy/Harmonic compatibility confirmed against official Gazebo matrix; native macOS integration is not installed or tested.
Current MockROSAdapter is an in-process state holder only, clearly marked mock. No ROS topics, services, trajectory execution, URDF/Xacro or Gazebo integration is present.
Future workspace: robot description → joint state/TF/RViz → ros2_control/Gazebo → MoveIt planning → supervised simulated pick-and-place. Run separately in Linux/VM/container; academy must remain functional when adapter is unavailable.
