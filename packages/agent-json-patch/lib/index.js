'use strict';

/**
* Let AI agents edit JSON safely.
*
* @module agent-json-patch
*
* @example
* var createView = require( 'agent-json-patch' ).createView;
* var safeApply = require( 'agent-json-patch' ).safeApply;
*
* var patch = [
*     {
*         'op': 'replace',
*         'path': '/title',
*         'value': 'Table'
*     }
* ];
* var state = {
*     'title': 'Chart',
*     'owner': 'Ana'
* };
* var options = {
*     'read': [ '/title' ],
*     'write': [ '/title' ]
* };
*
* var view = createView( state, options );
* // returns { 'title': 'Chart' }
*
* var newState = safeApply( state, patch, options ).state;
* // returns { 'title': 'Table', 'owner': 'Ana' }
*/

// MODULES //

var formatErrors = require( './format_errors.js' );
var createView = require( './create_view.js' );
var safeApply = require( './safe_apply.js' );


// EXPORTS //

// Must stay an object literal, as otherwise named imports do not work:
module.exports = {
	'createView': createView,
	'formatErrors': formatErrors,
	'safeApply': safeApply
};
