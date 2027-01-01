'use strict';

/*
    Small helpers to draw the pictures of the README as SVG, each one in a light and a dark version.
*/

// VARIABLES //

var FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
var MONO = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';

// Colors of each version. The surfaces are the ones of GitHub:
var THEMES = {
	'light': {
		'surface': '#ffffff',
		'card': '#f6f7f9',
		'line': '#d9dce1',
		'text': '#191919',
		'muted': '#5c6066',
		'good': '#0aac23',
		'goodwash': '#e7f7e9',
		'neutral': '#a9adb3',
		'warning': '#fbb315',
		'critical': '#dc3c3d',
		'badwash': '#fcebeb',
		'accent': '#257de0',
		'accentwash': '#e6f1fd',
		'rewrite': '#00b894',
		'patch': '#f47230',
		'agent': '#257de0'
	},
	'dark': {
		'surface': '#0d1117',
		'card': '#161b22',
		'line': '#30363d',
		'text': '#efefef',
		'muted': '#9ba1a8',
		'good': '#0aac23',
		'goodwash': '#10301a',
		'neutral': '#6e7681',
		'warning': '#fbb315',
		'critical': '#dc3c3d',
		'badwash': '#3a1a1d',
		'accent': '#338ced',
		'accentwash': '#13294a',
		'rewrite': '#00a888',
		'patch': '#e76624',
		'agent': '#338ced'
	}
};


// FUNCTIONS //

/**
* Escapes text for SVG.
*
* @private
* @param {string} str - text
* @returns {string} escaped text
*/
function escape( str ) {
	return String( str ).replace( /&/g, '&amp;' ).replace( /</g, '&lt;' ).replace( />/g, '&gt;' ).replace( /"/g, '&quot;' );
}

/**
* Creates an element.
*
* @private
* @param {string} name - element name
* @param {Array<Array>} attributes - name and value of each attribute
* @param {string} content - content
* @returns {string} SVG code
*/
function createElement( name, attributes, content ) {
	return '<' + name + attributes.map( toText ).join( '' ) + '>' + content + '</' + name + '>';

	function toText( attribute ) {
		return ' ' + attribute[ 0 ] + '="' + escape( attribute[ 1 ] ) + '"';
	}
}


// MAIN //

/**
* Draws a rectangle with round corners.
*
* @param {number} x - left
* @param {number} y - top
* @param {number} width - width
* @param {number} height - height
* @param {number} radius - radius of the corners
* @param {string} className - class, which sets the color
* @returns {string} SVG code
*/
function rect( x, y, width, height, radius, className ) {
	return createElement( 'rect', [ [ 'x', x ], [ 'y', y ], [ 'width', width ], [ 'height', height ], [ 'rx', radius ], [ 'class', className ] ], '' );
}

/**
* Writes text.
*
* @param {number} x - position
* @param {number} y - position of the baseline
* @param {string} str - text
* @param {string} className - classes, which set the size, the color and the alignment
* @returns {string} SVG code
*/
function text( x, y, str, className ) {
	return createElement( 'text', [ [ 'x', x ], [ 'y', y ], [ 'class', className ] ], escape( str ) );
}

/**
* Draws a path.
*
* @param {string} data - path data
* @param {string} className - class, which sets the color
* @returns {string} SVG code
*/
function path( data, className ) {
	return createElement( 'path', [ [ 'd', data ], [ 'class', className ] ], '' );
}

/**
* Groups elements.
*
* @param {string} className - classes, such as the one of an animation
* @param {Array<string>} children - SVG code of each element
* @returns {string} SVG code
*/
function group( className, children ) {
	return createElement( 'g', [ [ 'class', className ] ], children.join( '' ) );
}

/**
* Creates a picture.
*
* @param {string} theme - `light` or `dark`
* @param {number} width - width
* @param {number} height - height
* @param {string} title - description for screen readers
* @param {string} style - more CSS
* @param {Array<string>} children - SVG code of each element
* @returns {string} SVG document
*/
function picture( theme, width, height, title, style, children ) {
	var colors = THEMES[ theme ];
	var css;

	css = [
		'text{font-family:' + FONT + ';font-size:14px;fill:' + colors.text + '}',
		'.mono{font-family:' + MONO + ';font-size:12.5px}',
		'.muted{fill:' + colors.muted + '}',
		'.small{font-size:12px}',
		'.big{font-size:17px}',
		'.bold{font-weight:600}',
		'.middle{text-anchor:middle}',
		'.end{text-anchor:end}',
		'.onfill{fill:#ffffff;font-weight:600}',
		'.ondark{fill:#0b0b0b;font-weight:600}',
		'.rule{stroke:' + colors.line + ';stroke-width:1;fill:none}',
		'.arrow{stroke:' + colors.muted + ';stroke-width:1.5;fill:none}',
		'.tip{fill:' + colors.muted + '}',
		'.box{fill:' + colors.card + ';stroke:' + colors.line + '}'
	].concat( Object.keys( colors ).map( toRule ) ).join( '' );

	return [
		'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + width + ' ' + height + '" width="' + width + '" height="' + height + '" role="img">',
		'<title>' + escape( title ) + '</title>',
		'<style>' + css + style + '</style>',
		rect( 0, 0, width, height, 0, 'f-surface' ),
		children.join( '\n' ),
		'</svg>',
		''
	].join( '\n' );

	function toRule( name ) {
		return '.f-' + name + '{fill:' + colors[ name ] + '}';
	}
}


// EXPORTS //

module.exports = {
	'group': group,
	'path': path,
	'picture': picture,
	'rect': rect,
	'text': text
};
