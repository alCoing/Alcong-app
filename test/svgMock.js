// Jest에서 SVG import를 대체하는 가짜 컴포넌트
const React = require('react');

module.exports = (props) => React.createElement('Svg', props);
