"""Dataset chart renderer extracted from the legacy engineer_graphs module."""

import pandas as pd
from matplotlib.figure import Figure


def plot_frame(frame: pd.DataFrame, x: str, y: str, kind: str, title: str) -> Figure:
    plot = frame[[x, y]].dropna()
    if plot.empty:
        raise ValueError("The selected axes contain no rows with both values.")
    if len(plot) > 10_000:
        raise ValueError("Graph export supports up to 10,000 rows with values on both axes.")
    plot = plot.sort_values(x, kind="stable")
    if not pd.api.types.is_numeric_dtype(plot[x]):
        plot = plot.assign(**{x: plot[x].astype(str)})
    figure = Figure(figsize=(9, 5), layout="constrained")
    axes = figure.subplots()
    axis_plot = {"Scatter": axes.scatter, "Line": axes.plot, "Bar": axes.bar}
    axis_plot[kind](plot[x], plot[y], color="black")
    axes.set(xlabel=x, ylabel=y, title=title)
    axes.grid(axis="y", alpha=0.2)
    return figure
