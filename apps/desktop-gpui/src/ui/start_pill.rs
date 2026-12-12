use gpui::{Background, Hsla, linear_color_stop, linear_gradient, rgb};

use crate::theme::Theme;

pub fn fill(_theme: &Theme) -> Background {
    linear_gradient(
        90.,
        linear_color_stop(Hsla::from(rgb(0x000000)), 0.0),
        linear_color_stop(Hsla::from(rgb(0x000000)), 1.0),
    )
}

pub fn hover() -> Hsla {
    gpui::hsla(0., 0., 1., 0.14)
}

/// `border-l border-white/20` between the action and the caret.
pub fn divider() -> Hsla {
    gpui::hsla(0., 0., 1., 0.2)
}

/// `bg-white/5` under the caret.
pub fn caret_fill() -> Hsla {
    gpui::hsla(0., 0., 1., 0.1)
}

pub const CARET_ICON: &str = "icons/caret-down.svg";
pub const CARET_WIDTH: f32 = 10.;
pub const CARET_HEIGHT: f32 = 6.;
