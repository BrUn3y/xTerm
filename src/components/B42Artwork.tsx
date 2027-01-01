function Leaf({x, y, angle = 0, size = 1, soft = false}: {x: number; y: number; angle?: number; size?: number; soft?: boolean}) {
  return <g transform={`translate(${x} ${y}) rotate(${angle}) scale(${size})`}>
    <path className={soft ? 'b42-petal' : 'b42-leaf'} d="M0 0C-17-9-17-28 3-39 13-29 16-10 0 0Z"/>
    <path className="b42-vein" d="M0-2Q6-15 3-31m1 15-8-7m9 5 5-7"/>
  </g>;
}

function Blossom({x, y, size = 1}: {x: number; y: number; size?: number}) {
  return <g transform={`translate(${x} ${y}) scale(${size})`}>
    <path className="b42-flower" d="M-4-5C-22-11-13-28-3-24 4-23 8-17 7-9 15-21 28-11 23-3 21 3 15 7 8 6 18 10 16 25 6 23-1 23-6 14-6 9-13 20-27 13-23 4-21-2-13-7-4-5Z"/>
    <path className="b42-cross" d="m-5-6 10 12m-11-1 12-10"/>
  </g>;
}

export function B42Flourish() {
  return <svg className="b42-flourish" viewBox="0 0 360 86" fill="none" aria-hidden="true" focusable="false">
    <path className="b42-wash" d="M17 63C45 33 96 45 130 24c38-23 89-25 132 3 28 18 70 12 86 30-27 19-76 24-126 20-62-5-149-1-205-14Z"/>
    <path className="b42-stem" d="M10 73c49-26 82 8 131-18 50-27 84-26 123-12 28 10 50 6 83-17m-202 27c10-12 19-23 32-29m51 10c11 0 17-12 28-18m-179 46C65 53 54 47 40 47"/>
    <Leaf x={77} y={63} angle={-54} size={.65}/><Leaf x={108} y={65} angle={103} size={.68} soft/>
    <Leaf x={164} y={41} angle={-52} size={.76}/><Leaf x={231} y={36} angle={100} size={.73}/>
    <Leaf x={282} y={48} angle={-69} size={.65} soft/><Leaf x={314} y={44} angle={41} size={.63}/>
    <Blossom x={177} y={24} size={.67}/><Blossom x={258} y={17} size={.55}/>
    <path className="b42-pollen" d="m127 22 4-5 4 4-3 5Zm83 38 5-5 4 4-4 5Zm-171 1 4-4 4 3-4 5Z"/>
    <path className="b42-thread" d="M98 45c20-14 41-10 59-37m111 60c22 4 37-6 51-15"/>
  </svg>;
}

export function B42Sprig() {
  return <svg className="b42-sprig" viewBox="0 0 142 28" fill="none" aria-hidden="true" focusable="false">
    <path className="b42-stem" d="M8 20c28-13 43 5 66-4 22-8 40-15 60-8"/>
    <Leaf x={46} y={17} angle={-51} size={.37}/><Leaf x={87} y={11} angle={100} size={.37} soft/>
    <Blossom x={113} y={6} size={.21}/><circle className="b42-pollen" cx="27" cy="8" r="2"/>
  </svg>;
}

export function B42Poster() {
  return <div className="poster b42-poster" aria-hidden="true">
    <svg viewBox="0 0 180 230" fill="none" focusable="false">
      <path className="b42-wash" d="M170 81c7 34-10 53-26 74-17 22-13 39-42 51-30 13-77 8-91-25-12-29 11-48 21-72 9-22 5-49 28-64 40-26 101-6 110 36Z"/>
      <path className="b42-thread" d="M113 41c34-3 58 14 58 48m-19 64c-13 29-24 42-56 54M18 133c6-15 16-17 20-34"/>
      <path className="b42-stem" d="M62 201c48-37 23-65 44-97 8-15 19-20 29-34m-42 72c-12-17-39-26-47-45m54 22c16-10 37-10 49-30m-62 80c15-6 38-11 56-10"/>
      <Leaf x={75} y={184} angle={-54} size={1.15}/><Leaf x={88} y={169} angle={74} size={1.25}/>
      <Leaf x={91} y={141} angle={-49} size={.79} soft/><Leaf x={97} y={121} angle={-57} size={1.03}/>
      <Leaf x={109} y={101} angle={-34} size={.76} soft/><Leaf x={130} y={102} angle={80} size={.69}/>
      <Leaf x={62} y={116} angle={-84} size={.6}/><Leaf x={112} y={162} angle={37} size={.66}/>
      <Blossom x={135} y={70} size={.88}/><Blossom x={45} y={94} size={.76}/><Blossom x={145} y={159} size={.5}/>
      <path className="b42-pollen" d="m77 68 4-6 5 5-4 5Zm-43 58 4-5 4 4-3 5Zm113 0 4-5 4 4-4 5Z"/>
      <g className="b42-pollen"><circle cx="69" cy="53" r="1.8"/><circle cx="76" cy="49" r="1.2"/><circle cx="31" cy="143" r="2"/><circle cx="24" cy="149" r="1.1"/><circle cx="151" cy="114" r="1.6"/></g>
      <text className="b42-plate-label" x="19" y="26">B42 / FIELD NOTES</text>
      <text className="b42-plate-title" x="19" y="218">Grow at your own pace.</text>
    </svg>
  </div>;
}
