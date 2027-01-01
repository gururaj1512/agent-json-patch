'use strict';

/**
* Let AI agents edit JSON safely.
*
* @module agent-json-patch
*
* @example
* var createView = require( 'agent-json-patch' ).createView;
*
* var state = {
*     'title': 'Chart',
*     'owner': 'Ana'
* };
* var options = {
*     'read': [ '/title' ]
* };
*
* var view = createView( state, options );
* // returns { 'title': 'Chart' }
*/

// MODULES //

var createView = require( './create_view.js' );


// EXPORTS //

// Must stay an object literal, as otherwise named imports do not work:
module.exports = {
	'createView': createView
};
