"""Euler's formula on the complex plane — the README demo.

Render:
    manimgx render examples/euler.py Euler -r 1920x1080 --fps 60
"""

import numpy as np
import manimgx as m


class Euler(m.Scene):
    def construct(self) -> None:
        center = np.array([-3.55, -0.15, 0.0])
        radius = 2.15

        def point(theta: float):
            return center + radius * np.array([np.cos(theta), np.sin(theta), 0.0])

        title = m.Text("Euler's formula", font_size=42, weight="MEDIUM").to_edge(
            m.UP, buff=0.42
        )
        subtitle = m.Text(
            "the most beautiful equation in mathematics",
            font_size=21,
            color=m.GREY_B,
        ).next_to(title, m.DOWN, buff=0.14)

        re_axis = m.Arrow(
            center + m.LEFT * 2.95,
            center + m.RIGHT * 2.95,
            buff=0,
            stroke_width=2.4,
            color=m.GREY_B,
            tip_length=0.18,
        )
        im_axis = m.Arrow(
            center + m.DOWN * 2.65,
            center + m.UP * 2.65,
            buff=0,
            stroke_width=2.4,
            color=m.GREY_B,
            tip_length=0.18,
        )
        circle = m.Circle(radius=radius, color=m.TEAL, stroke_width=3).move_to(center)

        labels = m.VGroup(
            m.MathTex("1", font_size=24, color=m.GREY_B).move_to(
                center + m.RIGHT * (radius + 0.36) + m.DOWN * 0.3
            ),
            m.MathTex("-1", font_size=24, color=m.GREY_B).move_to(
                center + m.LEFT * (radius + 0.42) + m.DOWN * 0.56
            ),
            m.MathTex("i", font_size=24, color=m.GREY_B).move_to(
                center + m.UP * (radius + 0.33) + m.LEFT * 0.3
            ),
            m.MathTex("-i", font_size=24, color=m.GREY_B).move_to(
                center + m.DOWN * (radius + 0.6) + m.LEFT * 0.72
            ),
        )

        spokes = m.VGroup()
        for angle in np.arange(0, 2 * np.pi, np.pi / 6):
            direction = np.array([np.cos(angle), np.sin(angle), 0.0])
            spokes.add(
                m.DashedLine(
                    center,
                    center + radius * direction,
                    dash_length=0.03,
                    dashed_ratio=0.35,
                    stroke_width=1.0,
                    color=m.GREY_D,
                )
            )

        equation = m.MathTex(
            r"e^{i\theta} = \cos\theta + i\sin\theta",
            font_size=52,
            substrings_to_isolate=[r"e^{i\theta}", r"\cos\theta", r"i\sin\theta"],
        )
        equation.set_color_by_tex(r"e^{i\theta}", m.YELLOW)
        equation.set_color_by_tex(r"\cos\theta", m.BLUE)
        equation.set_color_by_tex(r"i\sin\theta", m.GREEN)
        equation.move_to([3.25, 1.35, 0])
        equation.scale_to_fit_width(5.5)

        divider = m.Line([0.75, 0.3, 0], [5.85, 0.3, 0], stroke_width=1, color=m.GREY_D)

        footer = m.Text(
            "ManimGX  ×  DeepSeek Harness", font_size=20, color=m.GREY_C
        ).move_to([0, -3.55, 0])

        note = m.Text(
            "θ is the angle from the\npositive real axis",
            font_size=21,
            color=m.GREY_B,
            line_spacing=1.25,
        ).move_to([3.25, -0.55, 0])

        theta = m.ValueTracker(np.pi / 9)

        angle_label = m.MathTex(r"\theta =", font_size=30, color=m.GREY_B)
        angle_value = m.DecimalNumber(
            20, num_decimal_places=0, font_size=30, color=m.YELLOW
        )
        angle_value.add_updater(
            lambda mob: mob.set_value(np.degrees(theta.get_value()))
        )
        angle_degree = m.Circle(
            radius=0.058, color=m.YELLOW, stroke_width=2.0
        )
        angle_degree.add_updater(
            lambda mob: mob.move_to(
                angle_value.get_right() + m.RIGHT * 0.05 + m.UP * 0.22
            )
        )
        angle_label.move_to([2.55, -1.55, 0])
        angle_value.next_to(angle_label, m.RIGHT, buff=0.14)
        angle_degree.move_to(
            angle_value.get_right() + m.RIGHT * 0.05 + m.UP * 0.22
        )
        angle_readout = m.VGroup(angle_label, angle_value, angle_degree)

        def vector():
            return m.Arrow(
                center,
                point(theta.get_value()),
                buff=0,
                stroke_width=5,
                color=m.YELLOW,
                tip_length=0.2,
            )

        def dot_at_point():
            return m.Dot(point(theta.get_value()), radius=0.075, color=m.YELLOW)

        def angle_arc():
            return m.Arc(
                radius=0.62,
                start_angle=0,
                angle=theta.get_value(),
                arc_center=center,
                stroke_width=2,
                color=m.YELLOW,
            )

        vec = m.always_redraw(vector)
        moving_dot = m.always_redraw(dot_at_point)
        arc = m.always_redraw(angle_arc)

        self.play(
            m.Create(re_axis),
            m.Create(im_axis),
            m.Create(circle),
            m.Create(spokes),
            m.Write(title),
            m.FadeIn(subtitle),
            m.FadeIn(labels),
            m.FadeIn(footer),
            run_time=1.8,
        )

        self.play(
            m.Write(equation),
            m.Create(divider),
            m.FadeIn(note),
            m.FadeIn(angle_readout),
            m.FadeIn(vec),
            m.FadeIn(moving_dot),
            run_time=1.4,
        )

        self.play(
            theta.animate.set_value(np.pi / 3),
            m.FadeIn(arc),
            run_time=2.2,
        )

        self.play(theta.animate.set_value(np.pi / 2), run_time=1.6)
        self.play(theta.animate.set_value(np.pi), run_time=2.4)

        identity = m.MathTex(r"e^{i\pi} + 1 = 0", font_size=58)
        identity.move_to([3.25, 1.35, 0])
        identity.scale_to_fit_width(5.0)
        identity_label = m.Text(
            "Euler's identity", font_size=30, color=m.YELLOW
        ).move_to([3.25, -0.55, 0])
        box = m.SurroundingRectangle(
            identity, buff=0.28, corner_radius=0.1, color=m.YELLOW, stroke_width=2
        )
        halo = m.Circle(radius=0.24, color=m.YELLOW, stroke_width=2).move_to(
            center + m.LEFT * radius
        )

        self.play(
            m.ReplacementTransform(equation, identity),
            m.FadeOut(note),
            m.FadeOut(divider),
            m.FadeIn(identity_label),
            m.Create(box),
            m.Create(halo),
            run_time=2.2,
        )
