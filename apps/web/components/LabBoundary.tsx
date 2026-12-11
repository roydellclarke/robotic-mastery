"use client";
import { Component, type ReactNode } from "react";
/** A failed WebGL renderer must not take down equations, controls or progress. */
export default class LabBoundary extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <div className="scene-loading" role="alert">
        <p>
          3D rendering is unavailable in this browser.
          <br />
          Enable WebGL or try another browser.
          <br />
          The numerical controls and equations remain available.
        </p>
      </div>
    ) : (
      this.props.children
    );
  }
}
