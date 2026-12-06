import numpy as np
import manimgx as m


class Welcome(m.Scene):
    def construct(self) -> None:
        axes = m.Axes(x_range=[-4, 4], y_range=[-1.5, 1.5])
        curve = axes.plot(lambda x: np.sin(x))
        label = m.Text("y = sin(x)").to_corner(m.UR)
        self.play(m.Create(axes), m.Write(label))
        self.play(m.Create(curve), run_time=1.2)
        self.wait(0.4)
        self.play(m.FadeOut(axes), m.FadeOut(curve), m.FadeOut(label))
        title = m.Text("ManimGX x DSH").to_edge(m.UP, buff=0.8)
        self.play(m.Write(title))
        dot = m.Circle(radius=0.35, color=m.YELLOW).shift(m.DOWN * 1.1)
        self.play(m.FadeIn(dot))
        self.play(dot.animate.scale(1.4), run_time=0.6)
        self.wait(0.5)
