'use strict';

/*
    Draws the animated picture at the top of the README: the same request with positions and with IDs.
*/

// MODULES //

var picture = require( './svg.js' ).picture;
var group = require( './svg.js' ).group;
var path = require( './svg.js' ).path;
var rect = require( './svg.js' ).rect;
var text = require( './svg.js' ).text;


// VARIABLES //

var WIDTH = 900;
var HEIGHT = 452;
var PANEL = 438;
var ROW = 44;
var ITEMS = [
	[ 'milk', 1 ],
	[ 'bread', 2 ],
	[ 'eggs', 6 ],
	[ 'rice', 1 ]
];

/*
    The styles show the end of the animation, so the picture is also right where animations do not run.
    One round takes 12 seconds: 15% is the first operation, and 45% the second one.
*/
var STYLE = [
	'.gone{opacity:0}',
	'.up{transform:translateY(-' + ROW + 'px)}',
	'.before{opacity:0}',
	'@media (prefers-reduced-motion:no-preference){',
	'.gone{animation:gone 12s infinite}',
	'.up{animation:up 12s infinite ease-in-out}',
	'.before{animation:before 12s infinite}',
	'.after{animation:after 12s infinite}',
	'.first{animation:first 12s infinite}',
	'.second{animation:after 12s infinite}',
	'}',
	'@keyframes gone{0%,18%{opacity:1}24%,97%{opacity:0}100%{opacity:1}}',
	'@keyframes up{0%,24%{transform:translateY(0)}32%,97%{transform:translateY(-' + ROW + 'px)}100%{transform:translateY(0)}}',
	'@keyframes before{0%,48%{opacity:1}52%,97%{opacity:0}100%{opacity:1}}',
	'@keyframes after{0%,48%{opacity:0}52%,97%{opacity:1}100%{opacity:0}}',
	'@keyframes first{0%,12%{opacity:0}15%,40%{opacity:1}45%,100%{opacity:0}}',
	'.first{opacity:0}'
].join( '' );


// FUNCTIONS //

/**
* Draws one side of the picture.
*
* @private
* @param {number} x - left
* @param {Object} side - what differs between the sides
* @returns {string} SVG code
*/
function drawPanel( x, side ) {
	var labels;
	var out;
	var top;

	top = 216;
	labels = [];
	out = [
		rect( x + 0.5, 58.5, PANEL - 1, HEIGHT - 60, 10, 'box' ),
		text( x + 20, 86, side.title, 'bold big' ),

		// The patch of the model:
		group( 'first', [ rect( x + 12, 100, PANEL - 24, 28, 6, 'f-accentwash' ) ] ),
		group( 'second', [ rect( x + 12, 130, PANEL - 24, 28, 6, 'f-accentwash' ) ] ),
		text( x + 20, 119, '1. remove   ' + side.paths[ 0 ], 'mono' ),
		text( x + 20, 149, '2. replace  ' + side.paths[ 1 ] + '  12', 'mono' ),
		path( 'M' + ( x + 20 ) + ' 172H' + ( x + PANEL - 20 ), 'rule' ),
		text( x + 32, 196, side.column, 'small muted' ),
		text( x + 130, 196, 'Item', 'small muted' ),
		text( x + PANEL - 32, 196, 'Quantity', 'small muted end' )
	];
	ITEMS.forEach( drawItem );
	out = out.concat( labels );

	// The result:
	out.push( group( 'after', [
		rect( x + 12, HEIGHT - 56, PANEL - 24, 40, 8, side.wash ),
		drawIcon( x + 34, HEIGHT - 36, side.isRight ),
		text( x + 54, HEIGHT - 31, side.result, 'bold' )
	] ) );
	return out.join( '\n' );

	function drawItem( item, i ) {
		var isChanged = ( i === side.changed );
		var y = top + ( i * ROW );
		var row = [
			rect( x + 20, y, PANEL - 40, ROW - 6, 6, 'f-surface' ),
			text( x + 130, y + 24, item[ 0 ], '' )
		];

		if ( isChanged ) {
			row.push( group( 'after', [ rect( x + 20, y, PANEL - 40, ROW - 6, 6, side.wash ), text( x + 130, y + 24, item[ 0 ], 'bold' ), text( x + PANEL - 32, y + 24, '12', 'bold end' ) ] ) );
			row.push( group( 'before', [ text( x + PANEL - 32, y + 24, item[ 1 ], 'end' ) ] ) );
		} else {
			row.push( text( x + PANEL - 32, y + 24, item[ 1 ], 'end' ) );
		}

		// An ID stays with its item, but a position stays where it is:
		if ( side.hasIDs ) {
			row.push( text( x + 32, y + 24, item[ 0 ], 'mono muted' ) );
		}
		out.push( group( ( i === 0 ) ? 'gone' : 'up', row ) );

		if ( !side.hasIDs ) {
			labels.push( group( ( i === ITEMS.length - 1 ) ? 'gone' : '', [ text( x + 32, y + 24, i, 'mono muted' ) ] ) );
		}
	}
}

/**
* Draws a check mark or a cross.
*
* @private
* @param {number} x - center
* @param {number} y - center
* @param {boolean} isRight - whether to draw a check mark
* @returns {string} SVG code
*/
function drawIcon( x, y, isRight ) {
	var data = ( isRight ) ? 'M' + ( x - 5 ) + ' ' + y + 'l4 4l7 -8' : 'M' + ( x - 4 ) + ' ' + ( y - 4 ) + 'l8 8m0 -8l-8 8';
	return rect( x - 11, y - 11, 22, 22, 11, ( isRight ) ? 'f-good' : 'f-critical' ) + '<path d="' + data + '" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round"/>';
}


// MAIN //

/**
* Draws the picture.
*
* @param {string} theme - `light` or `dark`
* @returns {string} SVG document
*/
function drawProblem( theme ) {
	return picture( theme, WIDTH, HEIGHT, 'A customer writes: remove the milk and make it 12 eggs. With a plain JSON Patch, the positions move up after the milk is removed, so the rice becomes 12. With agent-json-patch, the eggs become 12.', STYLE, [
		text( WIDTH / 2, 34, 'Customer: \u201cRemove the milk and make it 12 eggs.\u201d', 'bold big middle' ),
		drawPanel( 0, {
			'title': 'Plain JSON Patch',
			'column': 'Position',
			'paths': [ '/order/items/0', '/order/items/2/qty' ],
			'hasIDs': false,
			'changed': 3,
			'isRight': false,
			'wash': 'f-badwash',
			'result': 'No error, but the customer gets 12 rice.'
		}),
		drawPanel( WIDTH - PANEL, {
			'title': 'agent-json-patch',
			'column': 'ID',
			'paths': [ '/order/items/milk', '/order/items/eggs/qty' ],
			'hasIDs': true,
			'changed': 2,
			'isRight': true,
			'wash': 'f-goodwash',
			'result': 'The customer gets 12 eggs.'
		})
	] );
}


// EXPORTS //

module.exports = drawProblem;
