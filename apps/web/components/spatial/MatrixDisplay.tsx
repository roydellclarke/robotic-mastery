export default function MatrixDisplay({
  matrix,
  label,
  selectedColumn,
  precision = 3,
  selectedBlock,
  selectedCell,
}: {
  matrix: number[][];
  label: string;
  selectedColumn?: number;
  selectedCell?: [number, number];
  precision?: number;
  selectedBlock?: "rotation" | "translation" | "row";
}) {
  return (
    <div className="spatial-matrix">
      <table aria-label={label}>
        <caption>
          {label} · {matrix.length}×{matrix[0].length}
        </caption>
        <tbody>
          {matrix.map((row, i) => (
            <tr key={i}>
              {row.map((x, j) => (
                <td
                  key={j}
                  className={
                    (selectedCell?.[0] === i && selectedCell?.[1] === j) ||
                    j === selectedColumn ||
                    (selectedBlock === "rotation" && i < 3 && j < 3) ||
                    (selectedBlock === "translation" && i < 3 && j === 3) ||
                    (selectedBlock === "row" && i === 3)
                      ? "selected-column"
                      : matrix.length === 4 && i === 3
                        ? "homogeneous"
                        : j === 3
                          ? "translation"
                          : `basis-${j}`
                  }
                >
                  {(Math.abs(x) < 1e-10 ? 0 : x).toFixed(precision)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
