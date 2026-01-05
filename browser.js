var browser = (function(){
	'use strict';

	var host = 'https://www.reddit.com';

	var methods = {};

	methods.getUrl = function(id, sort, guid){
		$.mobile.loading('show');
		var reddit = '';
		if(id.indexOf('user/') > -1){
			reddit = id
		}
		else
		{
			reddit = 'r/' + id
		}
	
		var baseUrl = host + '/' + reddit + '/';
		var simpleSorts = ['hot', 'new', 'submitted'];
		var params = {
			limit: 25,
			include_over_18: true,
		}
		var options = {};

		if(sort === undefined){
			baseUrl += '.json';
		}
		else if(simpleSorts.includes(sort)){
			baseUrl += sort + '/.json'
		}
		else{
			baseUrl += 'top/.json';
			options['t'] = sort;
		}
	
		if(guid !== undefined){
			options['after'] = guid;
		}

		baseUrl = baseUrl + '?' + new URLSearchParams(Object.assign(params, options))
	
		return baseUrl;
	}

	methods.getSubmissions = async function(id, url) {
		var isUser = (url.indexOf('/user/') > -1);

		return await fetch('browse.php', {
				method: 'POST',
				headers: {'Content-Type': 'application/x-www-form-urlencoded'},
				body: 'url=' + encodeURIComponent(url)
			})
			.then(res => res.json())
			.then(json => json.data)
			.then(data => ({
				after: data.after,
				posts: data.children
			}))
			.catch(err => {
				$.mobile.loading('hide');
				var redditType = isUser ? 'user' : 'subreddit';
				if(confirm('There was an error loading this ' + redditType + '. Stay here?')){
					browser.displayError(id, isUser);
				}
				else{
					window.location = '';
				}
			});
	}

	methods.getGallery = async function(url){
		return await fetch('browse.php', {
				method: 'POST',
				headers: {'Content-Type': 'application/x-www-form-urlencoded'},
				body: 'url=' + encodeURIComponent(url)
			})
			.then(res => res.json())
			.then(json => json[0].data.children[0].data)
			.catch(err => {
				itemType = 'unknown';
				browseDisplay += '<p>This item cannot be displayed. Please try viewing the source directly.</p>';
				if(item.thumbnail){
					browseDisplay += '<img class="itemImage" src="' + item.thumbnail + '"/>';
				}
			});
	}

	methods.displayError = function(id, isUser){
		var redditId = id;
		if(isUser){
			redditId = 'user/' + id;
		}

		$('#audioMutedButton').show();

		$('#subredditButton').remove();

		var errorDisplay = '<section id="browseList" class="ui-grid-c">';
		errorDisplay = '<span id="top"></span>';
		var isFavorite = browser.isFavorite(redditId);
		if(isFavorite !== undefined){
			errorDisplay += '<button id="favoriteButton" onclick="browser.removeFavorite(\'' + redditId + '\')" class="ui-btn ui-corner-all ui-btn-inline">' + redditId + ' &#9733</button>';
		}
		else {
			errorDisplay += '<button id="favoriteButton" onclick="browser.addFavorite(\'' + redditId + '\')" class="ui-btn ui-corner-all ui-btn-inline">' + redditId + ' &#9734</button>';
		}

		errorDisplay += '<p>This page does not exist or was deleted.</p>';
		errorDisplay += '<a href="' + host + '/' + redditId + '" style="float:left" target="_blank">(source)</a>';
		$('#app').html(errorDisplay).trigger('create');
	}

	methods.displayList = function(id, sort, posts, after){
		$('#audioMutedButton').show();

		$('#subredditButton').remove();

		var browseList = '<section id="browseList" class="ui-grid-c">';
		browseList = '<span id="top"></span>';
		var isFavorite = browser.isFavorite(id);
		if(isFavorite !== undefined){
			browseList += '<button id="favoriteButton" onclick="browser.removeFavorite(\'' + id + '\')" class="ui-btn ui-corner-all ui-btn-inline">' + id + ' &#9733</button>';
		}
		else {
			browseList += '<button id="favoriteButton" onclick="browser.addFavorite(\'' + id + '\')" class="ui-btn ui-corner-all ui-btn-inline">' + id + ' &#9734</button>';
		}

		//sort
		browseList += '<select name="sortSelect" id="sortSelect" data-mini="true" data-inline="true">';
		browseList += '<option value="hot">Hot</option>';
		browseList += '<option value="new">New</option>';
		if(id.indexOf('user/') > -1){
			browseList += '<option value="submitted">Submitted</option>';
		}
		browseList += '<option value="hour">Top Now</option>';
		browseList += '<option value="day">Top Today</option>';
		browseList += '<option value="week">Top This Week</option>';
		browseList += '<option value="month">Top This Month</option>';
		browseList += '<option value="year">Top This Year</option>';
		browseList += '<option value="all">Top All Time</option>';
		browseList += '</select>';
		browseList += '<button id="navend" onclick="document.getElementById(\'end\').scrollIntoView()" class="ui-btn ui-corner-all ui-btn-inline">End</button>';
		browseList += '<br/>';

		posts.forEach(post => {
			if(post.data.preview != undefined || post.data.gallery_data != undefined){
				browseList += '<a id="' + post.data.name + '" class="item ui-bar ui-bar-a">';
				browseList += '<p class="title clamp">' + post.data.title + '</p>';
				browseList += '<img src="' + post.data.thumbnail + '"/>';
				browseList += '</a>';
			}
			else{
				browseList += '<a id="' + post.data.name + '" class="item ui-bar ui-bar-a">';
				browseList += '<p class="title clamp">' + post.data.title + '</p>';
				browseList += '</a>';
			}
		})

		browseList += '<br/><a href="#" id="nextButton" class="ui-btn ui-corner-all ui-btn-inline">Next</a>';
		browseList += '<span id="end"></span>';
		browseList += '<button id="navtop" onclick="document.getElementById(\'top\').scrollIntoView()" class="ui-btn ui-corner-all ui-btn-inline">Top</button>';
		browseList += '</section>'
		$('#app').html(browseList).trigger('create');

		$.mobile.loading('hide');

		if(sort !== undefined){
			var el = $('#sortSelect');
			el.val(sort).attr('selected', true).siblings('option').removeAttr('selected');
			el.selectmenu("refresh", true);
		}

		$('#sortSelect').on('change', function(){
			var sortSelected = $('#sortSelect').val();
			var url = browser.getUrl(id, sortSelected);
			browser.getSubmissions(id, url)
				.then((data) => {
					browser.displayList(id, sortSelected, data.posts, data.after);
				})
		})

		$('#nextButton').click(function(){
			var url = browser.getUrl(id, sort, after);
			browser.getSubmissions(id, url)
				.then((data) => {
					var concatenated = posts.concat(data.posts);
					var last = concatenated[concatenated.length - 1].data.name
					browser.displayList(id, sort, concatenated, last);
				})
		})
		
		$('.item').click(function(){
			browser.displayItem(id, sort, posts, this.id, after);
		})
	}

	methods.displayItem = function(id, sort, list, selected, after){
		$('#audioMutedButton').hide();

		var index = -1;
		var item = list.find(function(ele, i){
			index = i;
			return ele.data.name == selected;
		}).data;

		$('#subredditButton').remove();
		$('#header').append('<a href="#" id="subredditButton" class="ui-btn ui-corner-all ui-btn-inline">' + id + '</a>').trigger('create');
	
		var postAge = browser.getAge(item.created);
	
		var browseItem = '';
		var browseTitle = '';
		var browseNav = '';
		var browseDisplay = '';
		
		browseTitle += '<p class="title"><span id="itemTitle">' + item.title + '</span><br/>';
		browseTitle += '<a href="' + host + item.permalink + '" style="float:left" target="_blank">(source)</a>';
		if(id.indexOf('user/') === -1 && item.author !== null){
			var user = item.author;
			browseTitle += '<a href="#/user/' + user + '" target="_blank">(' + user + ')</a>';
			var usr = 'user/' + user;
			if(browser.isFavorite(usr)){
				browseTitle += '&#9733';
			}
			browseTitle += '&nbsp;';
		}
		browseTitle += '<span style="float:left">&nbsp;' + postAge + '&nbsp;</span>';
		browseTitle += '<span style="width:50%;position:relative;float:left;overflow-x:auto;">'
		if(item.subreddit !== undefined && !item.subreddit.includes('u_') && item.subreddit.toUpperCase() != id.toUpperCase()){
			var sub = item.subreddit;
			browseTitle += '<a href="#/r/' + sub + '" target="_blank">(' + sub + ')</a>';
			if(browser.isFavorite(sub)){
				browseTitle += '&#9733';
			}
			browseTitle += '&nbsp;';
		}
		browseTitle += '</span>';
		browseTitle += '</p>';

		browseNav += '<a href="#" class="nextItem ui-btn ui-corner-all ui-btn-inline">Next</a>';
		if(index > 0){
			browseNav += '<a href="#" class="backItem ui-btn ui-corner-all ui-btn-inline"><</a>';
		}
		
		browseDisplay += '</br>'

		var audioMuted = browser.getAudioMuted();
		var muted = audioMuted ? 'muted' : '';
		var itemType = '';
		var hasDownload = false;
		var fetchGallery = false;
		
		if (item.domain == "v.redd.it" && item.secure_media) {
			itemType = "FullVideo";

			browseDisplay += `<video controls autoplay loop ` + (muted ? 'muted' : '') + ` class="itemImage">
			<source src="` + item.secure_media.reddit_video.fallback_url + `" type="video/mp4" />
			</video>`
			
			browseNav += '<a id="contentDownload" class="ui-btn ui-corner-all ui-btn-inline" dlLink="' + item.secure_media.reddit_video.fallback_url + '">&darr;</a>';
			hasDownload = true;
		}
		else if(item.domain == "i.imgur.com" && item.url.includes('.gifv')){
			itemType = "FullVideo";

			browseDisplay += `<video controls autoplay loop ` + (muted ? 'muted' : '') + ` class="itemImage">
			<source src="` + item.preview.reddit_video_preview.fallback_url + `" type="video/mp4" />
			</video>`
			
			browseNav += '<a id="contentDownload" class="ui-btn ui-corner-all ui-btn-inline" dlLink="' + item.preview.reddit_video_preview.fallback_url + '">&darr;</a>';
			hasDownload = true;
		}
		else if (item.domain == "i.redd.it" || (item.domain == "i.imgur.com" && !item.url.includes('/a/')) || (item.post_hint == 'image' && !item.url.includes('gifs.com'))) {
			itemType = "FullImage";
			browseDisplay += '<img class="itemImage" src="' + item.url + '"/>';
			
			browseNav += '<a id="contentDownload" class="ui-btn ui-corner-all ui-btn-inline" dlLink="' + item.url + '">&darr;</a>';
			hasDownload = true;
		}
		else if (item.media) {
			itemType = "CompactEmbed";
			var source = item.secure_media_embed.media_domain_url + '?responsive=true&is_nightmode=true';
			browseDisplay += '<iframe class="itemImage" height="512" width="100%" src="' + source + '" allowfullscreen="true" style="width: 100%; margin: 0px auto;"></iframe>';

			if(item.url.includes('redgifs.com')){
				var med = item.media.oembed.thumbnail_url.split('/').at(-1).split('-')[0];

				var dlLink = 'https://media.redgifs.com/' + med + '.m4s';

				//browseItem += '<a id="contentDownload" href="' + dlLink + '" download="' + med + '" target="_blank">Download</a>';
				browseNav += '<a id="contentDownload" class="ui-btn ui-corner-all ui-btn-inline" dlLink="' + dlLink + '">&darr;</a>';
				hasDownload = true;
			}
		}
		else if (item.is_self) {
			itemType = "FullText";
			var html = item.selftext_html;
			browseDisplay += '<div id="textPost" class="post">';
			let txt = document.createElement("textarea");
		    txt.innerHTML = html;
			browseDisplay += txt.value;
			browseDisplay += '</div>'
		}
		else if(item.url.includes('gifs.com')){
			browseDisplay += '<iframe class="itemImage" height="512" width="100%" src="' + item.url + '" allowfullscreen="true" style="width: 100%; margin: 0px auto;"></iframe>';
			
			browseNav += '<a id="contentDownload" class="ui-btn ui-corner-all ui-btn-inline" dlLink="' + item.url + '">&darr;</a>';
			hasDownload = true;
		}
		else if (item.post_hint == 'link') {
			itemType = "CompactLink";
			browseDisplay += '<div id="linkPost" class="post">';
			browseDisplay += '<img src="' + item.thumbnail + '" class="itemImage"/><br/>';
			browseDisplay += '<a href="' + item.url + '" target="_blank">' + item.domain + '</a>';
			browseDisplay += '</div>';
		}	
		else if (item.is_gallery || (item.url_overridden_by_dest.startsWith('https://www.reddit.com/gallery/') && item.gallery_data)) {
			scroll(0,0);
			itemType = "FullGallery";

			var isMobileDevice = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);

			var order = item.gallery_data.items.map(item => item.media_id);
			var items = order.map(id => item.media_metadata[id]);

			var images = items.map(i => ({
				src: i.s.u ? i.s.u.split("?")[0].replace("preview", "i") : i.s.gif
			}))

			browseDisplay += '<div id="browseGallery" class="gallery">';

			for(var i = 0; i < images.length; i++){
				if(i == images.length - 1 && isMobileDevice){
					browseDisplay += '<a href="#" class="nextItem ui-btn ui-corner-all ui-btn-inline">Next</a>';
					if(index > 0){
						browseDisplay += '<a href="#" class="backItem ui-btn ui-corner-all ui-btn-inline"><</a>';
					}
				}

				browseDisplay += `
					<p>` + (i + 1) + `/` + images.length + `<p/>
					<div class="gallery-item ` + (i == 0 ? 'active' : '') + `">
						<img src="` + images[i].src + `" class="itemImage"></div>`
			}

			if(!isMobileDevice){
				browseDisplay += '<a href="#" class="nextItem ui-btn ui-corner-all ui-btn-inline">Next</a>';
					if(index > 0){
						browseDisplay += '<a href="#" class="backItem ui-btn ui-corner-all ui-btn-inline"><</a>';
					}
			}

			browseDisplay += '</div>';
		}
		else if(item.url_overridden_by_dest.startsWith('https://www.reddit.com/gallery/') && !item.gallery_data){
			fetchGallery = true;

			scroll(0,0);
			itemType = 'EmbeddedGallery';

			browseDisplay += '<div id="browseGallery" class="gallery"></div>';
		}
		else {
			itemType = 'unknown';
			browseDisplay += '<p>This item cannot be displayed. Please try viewing the source directly.</p>';
			if(item.thumbnail){
				browseDisplay += '<img class="itemImage" src="' + item.thumbnail + '"/>';
			}
		}

		var browseItem = browseTitle + browseNav + browseDisplay;
		$('#app').html(browseItem).trigger('create');
	
		$('#subredditButton').click(function(){
			browser.displayList(id, sort, list, after);
		})

		/*if(itemType == "FullGallery"){
			$('#itemTitle').append(' [Gallery]').trigger('create');
		}*/
	
		$('.nextItem').click(function(){
			if(index + 1 >= list.length){
				var url = browser.getUrl(id, sort, after);
				browser.getSubmissions(id, url)
					.then((data) => {
						var concatenated = list.concat(data.posts);
						var last = concatenated[concatenated.length - 1].data.name;
						$.mobile.loading('hide');
						browser.displayItem(id, sort, concatenated, concatenated[index + 1].data.name, last);
					})
			}
			else{
				browser.displayItem(id, sort, list, list[index + 1].data.name, after);
			}
		})
	
		$('.backItem').click(function(){
			browser.displayItem(id, sort, list, list[index - 1].data.name, after);
		})

		if(hasDownload){
			$('#contentDownload').click(function(){
				var url = $('#contentDownload').attr('dlLink');

				var form = document.createElement('form');
				form.method = 'POST';
				form.action = 'download.php';
				
				var input = document.createElement('input');
				input.type = 'hidden';
				input.name = 'url';
				input.value = url;
				
				form.appendChild(input);
				document.body.appendChild(form);
				form.submit();
			})
		}

		if(fetchGallery){
			var url = item.url_overridden_by_dest + '.json';
			browser.getGallery(url)
			.then(gallery => browser.displayGallery(gallery));
		}
	}

	methods.displayGallery = function(item){
		var browseGallery = '';
		var order = item.gallery_data.items.map(item => item.media_id);
		var items = order.map(id => item.media_metadata[id]);

		var images = items.map(i => ({
			src: i.s.u ? i.s.u.split("?")[0].replace("preview", "i") : i.s.gif
		}))

		for(var i = 0; i < images.length; i++){
			browseGallery += `
				<p>` + (i + 1) + `/` + images.length + `<p/>
				<div class="gallery-item ` + (i == 0 ? 'active' : '') + `">
					<img src="` + images[i].src + `" class="itemImage"></div>`
		}

		$('#browseGallery').append(browseGallery).trigger('create');
	}

	methods.getAge = function(timestamp){
		var d = new Date(timestamp * 1000);
		var now = new Date();
		var diff = now - d;
	
		var seconds = diff / 1000;
		if(seconds < 61){
			return Math.floor(seconds) + ' second' + (Math.floor(seconds) == 1 ? '' : 's')
		}
		var minutes = seconds / 60;
		if(minutes < 61){
			return Math.floor(minutes) + ' minute' + (Math.floor(minutes) == 1 ? '' : 's')
		}
		var hours = minutes / 60;
		if(hours < 25){
			return Math.floor(hours) + ' hour' + (Math.floor(hours) == 1 ? '' : 's')
		}
		var days = hours / 24;
		if(days < 32){
			return Math.floor(days) + ' day' + (Math.floor(days) == 1 ? '' : 's')
		}
		return d.toLocaleDateString();
	}

	methods.addFavorite = function(subreddit){
		var favorites = this.getFavorites();
		if(favorites.indexOf(subreddit) === -1 && subreddit !== '')
		{
			favorites.push(subreddit);
			favorites.sort();

			if (typeof (Storage) !== "undefined") {
				localStorage.setItem("favorites", JSON.stringify(favorites));
			}

			$('#favoriteButton').html(subreddit + ' &#9733');
			$('#favoriteButton').attr('onclick', 'browser.removeFavorite(\'' + subreddit + '\')');
		}
	}

	methods.getFavorites = function(){
		if (typeof (Storage) !== "undefined") {
			if(localStorage.getItem("favorites") !== null){
				var favorites = JSON.parse(localStorage.getItem("favorites"));
				return favorites;
			}
			return [];
		}
	}

	methods.isFavorite = function(subreddit){
		var favorites = this.getFavorites();
		return favorites.find(function(ele){return ele === subreddit.toLowerCase()})
	}

	methods.removeFavorite = function(subreddit){
		var favorites = this.getFavorites();
		favorites = favorites.filter(x => x !== subreddit);

		if (typeof (Storage) !== "undefined") {
			localStorage.setItem("favorites", JSON.stringify(favorites));
		}
	
		$('#favoriteButton').html(subreddit + ' &#9734');
		$('#favoriteButton').attr('onclick', 'browser.addFavorite(\'' + subreddit + '\')');
	}

	methods.setAudioMuted = function(audioMuted){
		if (typeof (Storage) !== "undefined") {
			localStorage.setItem("audioMuted", audioMuted);

			if(audioMuted){
				$('#audioMutedButton').html('&#128263;')
			}
			else{
				$('#audioMutedButton').html('&#128266;')
			}
		}
		else
		{
			$('#audioMutedButton').remove();
		}
	}

	methods.getAudioMuted = function(){
		if (typeof (Storage) !== "undefined") {
			if(localStorage.getItem("audioMuted") !== null){
				var audioMuted = localStorage.getItem("audioMuted")
				return audioMuted == 'true';
			}
			return true;
		}
	}

	return methods;
})();