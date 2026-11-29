import icons from './icons.js';
import { msg } from './text.js';

/**
 * Copy text and tell the user how it went.
 *
 * @param {string} str
 * @return {Promise}
 */
export function copyText( str ) {
	// eslint-disable-next-line compat/compat -- feature-checked here
	const done = navigator.clipboard ? navigator.clipboard.writeText( str ) : Promise.reject();
	return done.then(
		() => mw.notify( msg( 'tacp-copied' ) ),
		() => mw.notify( msg( 'tacp-copy-failed' ), { type: 'error' } )
	);
}

/**
 * Only http(s) and relative URLs may be navigated to; anything else
 * (javascript:, data:) from a registered mode is dropped.
 *
 * @param {string} url
 * @return {string|null} Absolute URL
 */
export function safeUrl( url ) {
	if ( typeof url !== 'string' || !url ) {
		return null;
	}
	try {
		const abs = new URL( url, location.href );
		return abs.protocol === 'http:' || abs.protocol === 'https:' ? abs.href : null;
	} catch ( e ) {
		return null;
	}
}

// Codex thumbnails are 40 CSS pixels wide
const THUMB_CSS_WIDTH = 40;

/**
 * Thumbnail width in device pixels: 40 × devicePixelRatio, at most 3×.
 *
 * @return {number}
 */
export function thumbWidth() {
	const ratio = Math.min( Math.max( window.devicePixelRatio || 1, 1 ), 3 );
	return Math.round( THUMB_CSS_WIDTH * ratio );
}

/**
 * A root page in the User namespace (User:Foo, not User:Foo/Bar).
 *
 * @param {mw.Title} t
 * @return {boolean}
 */
export function isUserRoot( t ) {
	return !!t && t.getNamespaceId() === ( mw.config.get( 'wgNamespaceIds' ) || {} ).user &&
		!t.getMainText().includes( '/' );
}

/**
 * Result item for a wiki page, with the standard secondary actions.
 *
 * @param {string|mw.Title} title
 * @param {Object} [extra] Fields to add or override
 * @return {Object|null}
 */
export function pageItem( title, extra ) {
	const t = typeof title === 'string' ? mw.Title.newFromText( title ) : title;
	if ( !t ) {
		return null;
	}
	const ns = t.getNamespaceId();
	const prefixed = t.getPrefixedText();
	// Change-history subpages are navigation artefacts, not useful results
	if ( /\/change[ _]history$/i.test( prefixed ) ) {
		return null;
	}
	// "Help:Guide" is shown as one label, with the namespace in its own span
	const namespace = prefixed.slice( 0, prefixed.length - t.getMainText().length );
	const ids = mw.config.get( 'wgNamespaceIds' ) || {};
	const isFile = ns === ids.file;
	// Audio files have no useful still image; show a speaker instead
	const isAudio = isFile && /\.(?:mp3|ogg|oga|wav|flac|m4a|aac|opus)$/i.test( t.getMainText() );
	// Direct "Category:" / "User:" searches should look like their dedicated
	// modes: a tag for categories, an avatar for a user's root page.
	const isCategory = ns === ids.category;
	const userRoot = isUserRoot( t );
	const actions = ns < 0 ? [] : [
		{ id: 'edit', label: msg( 'tacp-action-edit' ), icon: icons.edit, url: t.getUrl( { action: 'edit' } ) },
		{ id: 'history', label: msg( 'tacp-action-history' ), icon: icons.history, url: t.getUrl( { action: 'history' } ) }
	];
	const item = Object.assign( {
		id: 'page:' + prefixed,
		label: ns === 0 ? prefixed : t.getMainText(),
		badge: '',
		namespace,
		title: prefixed,
		url: t.getUrl(),
		icon: isAudio ? icons.volumeUp :
			isFile ? icons.image :
				isCategory ? icons.tag :
					userRoot ? icons.user :
						ns < 0 ? icons.specialPages : icons.article,
		actions
	}, extra );
	if ( isFile && !isAudio && !item.thumbnail ) {
		// Special:Redirect/file renders a thumbnail of the file itself, with
		// no extra API request. Use the standard thumbnail so the icon keeps
		// the same box and border as every other thumbnail.
		item.thumbnail = {
			url: mw.util.getUrl( 'Special:Redirect/file/' + t.getMainText(), { width: thumbWidth() } ),
			width: thumbWidth()
		};
	}
	return item;
}
